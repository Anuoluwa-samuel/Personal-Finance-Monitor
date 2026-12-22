import { describe, expect, it } from "vitest";
import { suggestCategory, type CategoryHistory } from "@/lib/category-suggestion";

const h = (description: string, categoryId: string, kind: "income" | "expense" = "expense"): CategoryHistory => ({ description, categoryId, kind });
const history = [h("Lunch at Mama Put", "food"), h("Bolt to work", "transport"), h("POS PURCHASE AT SHOPRITE IKEJA", "groceries"), h("Bolt home", "transport"), h("Shoprite snacks", "food"), h("Shoprite weekly", "groceries"), h("Salary", "salary", "income")];

describe("suggestCategory", () => {
  it("uses the same description, ignoring case and punctuation", () => {
    expect(suggestCategory(history, "  bolt TO work! ", "expense")).toBe("transport");
  });
  it("goes by the words shared with past entries, the most frequent category winning", () => {
    expect(suggestCategory(history, "Bolt ride", "expense")).toBe("transport");
    expect(suggestCategory(history, "SHOPRITE LEKKI", "expense")).toBe("groceries");
  });
  it("only looks at the same kind", () => {
    expect(suggestCategory(history, "Salary", "expense")).toBeNull();
    expect(suggestCategory(history, "December salary", "income")).toBe("salary");
  });
  it("suggests nothing for new or meaningless text", () => {
    for (const text of ["", "Netflix", "POS PURCHASE 12345", "at"]) expect(suggestCategory(history, text, "expense")).toBeNull();
    expect(suggestCategory([], "Lunch", "expense")).toBeNull();
  });
});
