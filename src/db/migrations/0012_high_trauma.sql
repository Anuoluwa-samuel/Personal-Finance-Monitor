CREATE TABLE "money_transfer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"from_account_id" uuid NOT NULL,
	"to_account_id" uuid NOT NULL,
	"amount" numeric(18, 4) NOT NULL,
	"transfer_date" date NOT NULL,
	"note" varchar(200),
	"idempotency_key" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "money_transfer_accounts_differ" CHECK ("money_transfer"."from_account_id" <> "money_transfer"."to_account_id"),
	CONSTRAINT "money_transfer_amount_range" CHECK ("money_transfer"."amount" > 0 and "money_transfer"."amount" < 1000000000000)
);
--> statement-breakpoint
ALTER TABLE "money_transfer" ADD CONSTRAINT "money_transfer_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "money_transfer" ADD CONSTRAINT "money_transfer_from_owner_fk" FOREIGN KEY ("from_account_id","user_id") REFERENCES "public"."money_account"("id","user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "money_transfer" ADD CONSTRAINT "money_transfer_to_owner_fk" FOREIGN KEY ("to_account_id","user_id") REFERENCES "public"."money_account"("id","user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "money_transfer_user_idem_uq" ON "money_transfer" USING btree ("user_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "money_transfer_user_date_idx" ON "money_transfer" USING btree ("user_id","transfer_date" DESC NULLS LAST);