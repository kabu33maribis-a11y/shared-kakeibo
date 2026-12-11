import {
  collection,
  deleteDoc,
  doc,
  getDocsFromServer,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirestoreDb } from "@/lib/firebase";
import { moveDateToYearMonth } from "@/features/expenses/settlement";
import type { Expense, ExpenseInput } from "@/types";
import { isUtilityType, normalizeMemberKey } from "@/types";

function mapExpenseDocument(
  id: string,
  data: Record<string, unknown>,
): Expense {
  return {
    id,
    date: String(data.date ?? ""),
    category: data.category as Expense["category"],
    title: String(data.title ?? ""),
    amount: Number(data.amount ?? 0),
    paidBy: normalizeMemberKey(data.paidBy) ?? "member1",
    note: data.note ? String(data.note) : undefined,
    utilityType: isUtilityType(data.utilityType) ? data.utilityType : undefined,
    createdAt: data.createdAt as Expense["createdAt"],
  };
}

export async function deleteExpense(groupId: string, expenseId: string) {
  const expenseRef = doc(
    getFirestoreDb(),
    "groups",
    groupId,
    "expenses",
    expenseId,
  );

  await deleteDoc(expenseRef);
}

export async function moveExpensesToMonth(
  groupId: string,
  expenses: Pick<Expense, "id" | "date">[],
  targetYearMonth: string,
) {
  if (expenses.length === 0) {
    return;
  }
  if (expenses.length > 500) {
    throw new Error("一度に移動できる支出は500件までです。");
  }

  const db = getFirestoreDb();
  const batch = writeBatch(db);

  expenses.forEach((expense) => {
    const expenseRef = doc(db, "groups", groupId, "expenses", expense.id);
    batch.update(expenseRef, {
      date: moveDateToYearMonth(expense.date, targetYearMonth),
    });
  });

  await batch.commit();
}

export async function addExpense(groupId: string, input: ExpenseInput) {
  await addExpenses(groupId, [input]);
}

export async function addExpenses(groupId: string, inputs: ExpenseInput[]) {
  if (inputs.length === 0) {
    return;
  }
  if (inputs.length > 500) {
    throw new Error("一度に保存できる支出は500件までです。");
  }

  const db = getFirestoreDb();
  const expensesRef = collection(
    db,
    "groups",
    groupId,
    "expenses",
  );
  const batch = writeBatch(db);

  inputs.forEach((input) => {
    const { note, utilityType, ...requiredFields } = input;
    batch.set(doc(expensesRef), {
      ...requiredFields,
      ...(note === undefined ? {} : { note }),
      ...(utilityType === undefined ? {} : { utilityType }),
      createdAt: serverTimestamp(),
    });
  });

  await batch.commit();
}

export function subscribeExpenses(
  groupId: string,
  callback: (expenses: Expense[]) => void,
): Unsubscribe {
  const expensesRef = collection(
    getFirestoreDb(),
    "groups",
    groupId,
    "expenses",
  );
  const expensesQuery = query(expensesRef, orderBy("date", "desc"));

  return onSnapshot(expensesQuery, (snapshot) => {
    const expenses = snapshot.docs.map((document) =>
      mapExpenseDocument(document.id, document.data()),
    );
    callback(expenses);
  });
}

/** キャッシュを使わずサーバーから最新の明細を取得する */
export async function fetchExpensesFromServer(
  groupId: string,
): Promise<Expense[]> {
  const expensesRef = collection(
    getFirestoreDb(),
    "groups",
    groupId,
    "expenses",
  );
  const snapshot = await getDocsFromServer(
    query(expensesRef, orderBy("date", "desc")),
  );
  return snapshot.docs.map((document) =>
    mapExpenseDocument(document.id, document.data()),
  );
}
