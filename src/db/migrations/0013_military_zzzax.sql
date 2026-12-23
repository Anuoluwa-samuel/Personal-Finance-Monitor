CREATE TYPE "public"."debt_direction" AS ENUM('owed_to_me', 'i_owe');--> statement-breakpoint
CREATE TABLE "debt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"direction" "debt_direction" NOT NULL,
	"person" varchar(60) NOT NULL,
	"amount" numeric(18, 4) NOT NULL,
	"debt_date" date NOT NULL,
	"due_date" date,
	"note" varchar(200),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "debt_amount_range" CHECK ("debt"."amount" > 0 and "debt"."amount" < 1000000000000),
	CONSTRAINT "debt_person_nonblank" CHECK (length(btrim("debt"."person")) > 0)
);
--> statement-breakpoint
CREATE TABLE "debt_repayment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"debt_id" uuid NOT NULL,
	"amount" numeric(18, 4) NOT NULL,
	"paid_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "debt_repayment_amount_positive" CHECK ("debt_repayment"."amount" > 0)
);
--> statement-breakpoint
ALTER TABLE "debt" ADD CONSTRAINT "debt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "debt_repayment" ADD CONSTRAINT "debt_repayment_debt_id_debt_id_fk" FOREIGN KEY ("debt_id") REFERENCES "public"."debt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "debt_user_idx" ON "debt" USING btree ("user_id","debt_date" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "debt_repayment_debt_idx" ON "debt_repayment" USING btree ("debt_id");