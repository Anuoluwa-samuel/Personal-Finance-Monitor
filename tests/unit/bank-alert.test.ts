import { describe, expect, it } from "vitest";
import { readBankAlert } from "@/lib/bank-alert";

// Made-up alerts in the layouts Nigerian banks and wallets use.
describe("readBankAlert", () => {
  it.each([
    [
      "debit with labelled lines and a balance",
      "Acct: ******1234\nAmt: NGN5,000.00 DR\nDesc: POS PURCHASE AT SHOPRITE\nAvail Bal: NGN20,000.00\nDate: 22-Dec-2026 14:03",
      { amount: "5000.00", kind: "expense", description: "POS PURCHASE AT SHOPRITE", date: "2026-12-22" },
    ],
    [
      "heading says Debit, day-first numeric date",
      "Debit\nAmt:NGN2,000.00\nAcc:123***456\nDesc:TRF TO JOHN DOE\nDate:05/12/2026\nAvail Bal:NGN9,999.50",
      { amount: "2000.00", kind: "expense", description: "TRF TO JOHN DOE", date: "2026-12-05" },
    ],
    [
      "credit on one line",
      "Txn: Credit Ac:2XX..89X Amt:NGN 50,000.00 Des:SALARY DECEMBER Date:22-DEC-2026 09:00 Bal:NGN 70,000.00",
      { amount: "50000.00", kind: "income", description: "SALARY DECEMBER", date: "2026-12-22" },
    ],
    [
      "balance listed before the amount",
      "Bal: N90,000.00\nCR Amt: 1,500\nNarration: Refund\nDT: 01/02/26",
      { amount: "1500.00", kind: "income", description: "Refund", date: "2026-02-01" },
    ],
    ["wallet sentence, money out", "You sent ₦5,000.00 to Ada Obi. Your new balance is ₦1,200.00", { amount: "5000.00", kind: "expense", description: "To Ada Obi", date: null }],
    ["wallet sentence, money in", "You've received ₦10,000 from Chidi Eze on 2026-12-20", { amount: "10000.00", kind: "income", description: "From Chidi Eze", date: "2026-12-20" }],
  ])("reads a %s", (_name, text, expected) => {
    expect(readBankAlert(text)).toEqual(expected);
  });

  it("leaves unknown parts empty", () => {
    expect(readBankAlert("NGN300")).toEqual({ amount: "300.00", kind: null, description: "", date: null });
    expect(readBankAlert("NGN300 31/02/2026")?.date).toBeNull();
  });

  it("gives nothing when there is no amount, only a balance or account number", () => {
    expect(readBankAlert("Hello, see you on 22/12/2026")).toBeNull();
    expect(readBankAlert("Acct 0123456789 Avail Bal: NGN4,000.00")).toBeNull();
    expect(readBankAlert("")).toBeNull();
  });
});
