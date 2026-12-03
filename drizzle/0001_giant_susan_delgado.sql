CREATE TYPE "public"."currency" AS ENUM('IDR', 'USD');--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "currency" "currency" DEFAULT 'IDR' NOT NULL;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "original_amount" numeric(15, 2);--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "exchange_rate" numeric(12, 2);