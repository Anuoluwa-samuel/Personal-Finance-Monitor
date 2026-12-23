"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/errors";
import { userOrLogin } from "@/server/action-user";
import { addRepayment, createDebt, deleteDebt, deleteRepayment } from "@/server/debts";
import { failure, text, type FormState } from "@/server/form";

export async function createDebtAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const userId = await userOrLogin();
  const v = { direction: text(fd, "direction"), person: text(fd, "person"), amount: text(fd, "amount"), debtDate: text(fd, "debtDate"), dueDate: text(fd, "dueDate"), note: text(fd, "note") };
  try {
    await createDebt(userId, v as never);
  } catch (e) {
    return failure(e, v);
  }
  revalidatePath("/debts");
  redirect("/debts");
}

export async function addRepaymentAction(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const userId = await userOrLogin();
  const v = { amount: text(fd, "amount"), paidDate: text(fd, "paidDate") };
  try {
    await addRepayment(userId, id, v);
  } catch (e) {
    return failure(e, v);
  }
  revalidatePath("/debts");
  redirect("/debts");
}

export async function deleteDebtAction(id: string): Promise<void> {
  const userId = await userOrLogin();
  try {
    await deleteDebt(userId, id);
  } catch (e) {
    if (!(e instanceof AppError)) throw e;
  }
  revalidatePath("/debts");
}

export async function deleteRepaymentAction(id: string): Promise<void> {
  const userId = await userOrLogin();
  try {
    await deleteRepayment(userId, id);
  } catch (e) {
    if (!(e instanceof AppError)) throw e;
  }
  revalidatePath("/debts");
}
