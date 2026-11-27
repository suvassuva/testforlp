import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_faq_sets_kind" AS ENUM('standard', 'branch-template');
  CREATE TABLE "pages_blocks_faq" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "_path" text NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "faq_set_id" integer,
    "block_name" varchar
  );

  CREATE TABLE "_pages_v_blocks_faq" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "_path" text NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "faq_set_id" integer,
    "_uuid" varchar,
    "block_name" varchar
  );

  CREATE TABLE "faq_sets_target_paths" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "path" varchar NOT NULL
  );

  CREATE TABLE "faq_sets_faqs" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "question" varchar NOT NULL,
    "answer" varchar NOT NULL
  );

  CREATE TABLE "faq_sets" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" varchar NOT NULL,
    "slug" varchar NOT NULL,
    "heading" varchar DEFAULT 'Frequently asked questions' NOT NULL,
    "kind" "enum_faq_sets_kind" DEFAULT 'standard' NOT NULL,
    "enabled" boolean DEFAULT true NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "faq_sets_id" integer;
  ALTER TABLE "pages_blocks_faq" ADD CONSTRAINT "pages_blocks_faq_faq_set_id_faq_sets_id_fk" FOREIGN KEY ("faq_set_id") REFERENCES "public"."faq_sets"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_faq" ADD CONSTRAINT "pages_blocks_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_faq" ADD CONSTRAINT "_pages_v_blocks_faq_faq_set_id_faq_sets_id_fk" FOREIGN KEY ("faq_set_id") REFERENCES "public"."faq_sets"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_faq" ADD CONSTRAINT "_pages_v_blocks_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "faq_sets_target_paths" ADD CONSTRAINT "faq_sets_target_paths_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."faq_sets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "faq_sets_faqs" ADD CONSTRAINT "faq_sets_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."faq_sets"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_faq_order_idx" ON "pages_blocks_faq" USING btree ("_order");
  CREATE INDEX "pages_blocks_faq_parent_id_idx" ON "pages_blocks_faq" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_faq_path_idx" ON "pages_blocks_faq" USING btree ("_path");
  CREATE INDEX "pages_blocks_faq_faq_set_idx" ON "pages_blocks_faq" USING btree ("faq_set_id");
  CREATE INDEX "_pages_v_blocks_faq_order_idx" ON "_pages_v_blocks_faq" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_faq_parent_id_idx" ON "_pages_v_blocks_faq" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_faq_path_idx" ON "_pages_v_blocks_faq" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_faq_faq_set_idx" ON "_pages_v_blocks_faq" USING btree ("faq_set_id");
  CREATE INDEX "faq_sets_target_paths_order_idx" ON "faq_sets_target_paths" USING btree ("_order");
  CREATE INDEX "faq_sets_target_paths_parent_id_idx" ON "faq_sets_target_paths" USING btree ("_parent_id");
  CREATE INDEX "faq_sets_faqs_order_idx" ON "faq_sets_faqs" USING btree ("_order");
  CREATE INDEX "faq_sets_faqs_parent_id_idx" ON "faq_sets_faqs" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "faq_sets_name_idx" ON "faq_sets" USING btree ("name");
  CREATE UNIQUE INDEX "faq_sets_slug_idx" ON "faq_sets" USING btree ("slug");
  CREATE INDEX "faq_sets_updated_at_idx" ON "faq_sets" USING btree ("updated_at");
  CREATE INDEX "faq_sets_created_at_idx" ON "faq_sets" USING btree ("created_at");
  INSERT INTO "faq_sets" ("name", "slug", "heading", "kind", "enabled")
  VALUES (
    'Default branch FAQs',
    'default-branch-faqs',
    'Questions about selling gold in {{branch}}',
    'branch-template',
    true
  );
  INSERT INTO "faq_sets_faqs" ("_order", "_parent_id", "id", "question", "answer")
  SELECT seed."faq_order", faq_sets."id", seed."faq_id", seed."question", seed."answer"
  FROM "faq_sets"
  CROSS JOIN (VALUES
    (1, 'default-branch-faq-1', 'What documents are required to sell gold in {{branch}}?', 'Carry a valid government identity document such as Aadhaar, PAN, or voter ID. Purchase bills are generally not mandatory for inherited or older jewellery.'),
    (2, 'default-branch-faq-2', 'Can I sell broken or damaged jewellery?', 'Yes. Valuation is primarily based on tested purity and weight, so broken, damaged, or outdated ornaments can still be evaluated.'),
    (3, 'default-branch-faq-3', 'How is gold purity tested?', 'Attica uses German XRF technology for accurate, non-destructive purity testing. The jewellery remains intact and the result is displayed openly.'),
    (4, 'default-branch-faq-4', 'How quickly will I receive payment?', 'Payment is completed immediately after you accept the valuation. Available methods generally include cash, UPI, and bank transfer.'),
    (5, 'default-branch-faq-5', 'Can Attica help release pledged gold?', 'Yes. The branch team can explain the pledged-gold release process and assist with evaluating the jewellery after it is released.'),
    (6, 'default-branch-faq-6', 'Do I have to accept the valuation?', 'No. The evaluation and offer are explained first, and you decide whether you would like to proceed with the sale.')
  ) AS seed("faq_order", "faq_id", "question", "answer")
  WHERE faq_sets."slug" = 'default-branch-faqs';
  INSERT INTO "faq_sets" ("name", "slug", "heading", "kind", "enabled")
  VALUES ('Sell Gold FAQs', 'sell-gold-faqs', 'Frequently Asked Questions', 'standard', true);
  INSERT INTO "faq_sets_target_paths" ("_order", "_parent_id", "id", "path")
  SELECT 1, "id", 'sell-gold-faq-path-1', '/services/sell-gold'
  FROM "faq_sets" WHERE "slug" = 'sell-gold-faqs';
  INSERT INTO "faq_sets_faqs" ("_order", "_parent_id", "id", "question", "answer")
  SELECT seed."faq_order", faq_sets."id", seed."faq_id", seed."question", seed."answer"
  FROM "faq_sets"
  CROSS JOIN (VALUES
    (1, 'sell-gold-faq-1', 'How can I sell gold quickly and safely?', 'Visit a trusted buyer such as Attica Gold Company with your gold and valid identification. Your gold is tested, weighed, and valued transparently using the current market rate. Once you accept the offer, payment is completed through cash, UPI, or bank transfer.'),
    (2, 'sell-gold-faq-2', 'Is it safe to sell gold through professional buyers?', 'Yes. Choose a verified buyer operating from secure premises with trained staff, transparent purity testing, accurate weighing, and proper transaction records. You should be able to review the evaluation before accepting an offer.'),
    (3, 'sell-gold-faq-3', 'What types of gold can I sell?', 'You can sell gold jewellery, coins, bars, broken ornaments, and old or unused pieces. The valuation is primarily based on verified purity and net gold weight rather than the design or condition.'),
    (4, 'sell-gold-faq-4', 'How is the gold price calculated when selling?', 'The value is calculated using verified purity, net gold weight, and the applicable live gold rate. Attica uses non-destructive XRF testing and calibrated digital scales so the calculation can be explained clearly.'),
    (5, 'sell-gold-faq-5', 'Do I need original bills to sell gold?', 'Original purchase bills are generally not required. A valid government-issued identity document such as Aadhaar, PAN, passport, or voter ID is normally required to complete the transaction.'),
    (6, 'sell-gold-faq-6', 'How long does it take to sell gold?', 'Purity testing, weighing, valuation, and payment can usually be completed during one branch visit. The exact duration depends on the number and type of items being evaluated.'),
    (7, 'sell-gold-faq-7', 'Will gemstones or stones affect my gold value?', 'Only the verified gold content is used for the gold valuation. The weight of gemstones, diamonds, and other non-gold materials is excluded before the final gold value is calculated.'),
    (8, 'sell-gold-faq-8', 'Can I sell only a part of my gold?', 'Yes. You can choose which items you want to sell and retain the rest. There is no requirement to sell all your gold in a single transaction.'),
    (9, 'sell-gold-faq-9', 'Is it better to sell gold when prices are high?', 'A higher market rate can increase the value offered for the same purity and weight. You can monitor current rates, but the right time to sell also depends on your individual financial needs.'),
    (10, 'sell-gold-faq-10', 'Why should I choose selling gold instead of taking a gold loan?', 'Selling provides funds without interest or repayment obligations, while a gold loan must be repaid and keeps the jewellery pledged. The better option depends on whether you want to retain the jewellery and can comfortably repay a loan.')
  ) AS seed("faq_order", "faq_id", "question", "answer")
  WHERE faq_sets."slug" = 'sell-gold-faqs';
  INSERT INTO "faq_sets" ("name", "slug", "heading", "kind", "enabled")
  VALUES ('Homepage FAQs', 'homepage-faqs', 'Frequently Asked Questions', 'standard', true);
  INSERT INTO "faq_sets_target_paths" ("_order", "_parent_id", "id", "path")
  SELECT 1, "id", 'homepage-faq-path-1', '/'
  FROM "faq_sets" WHERE "slug" = 'homepage-faqs';
  INSERT INTO "faq_sets_faqs" ("_order", "_parent_id", "id", "question", "answer")
  SELECT seed."faq_order", faq_sets."id", seed."faq_id", seed."question", seed."answer"
  FROM "faq_sets"
  CROSS JOIN (VALUES
    (1, 'homepage-faq-1', 'How is the gold rate decided?', 'Your offer is based on the live market rate, purity and net weight.'),
    (2, 'homepage-faq-2', 'How will I get payment?', 'Payment is made immediately through the available compliant payment methods.'),
    (3, 'homepage-faq-3', 'What types of gold do you buy?', 'We evaluate jewellery, ornaments, coins, broken gold and other gold items.'),
    (4, 'homepage-faq-4', 'Is my gold safe during evaluation?', 'Yes. Evaluation happens in front of you through a documented process.'),
    (5, 'homepage-faq-5', 'Do you deduct any charges?', 'Any applicable deductions are explained before you accept the final offer.'),
    (6, 'homepage-faq-6', 'Do I need to bring documents?', 'Please carry a valid government-issued identity document.')
  ) AS seed("faq_order", "faq_id", "question", "answer")
  WHERE faq_sets."slug" = 'homepage-faqs';
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_faq_sets_fk" FOREIGN KEY ("faq_sets_id") REFERENCES "public"."faq_sets"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_faq_sets_id_idx" ON "payload_locked_documents_rels" USING btree ("faq_sets_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_faq_sets_fk";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_faq_sets_id_idx";
  ALTER TABLE "pages_blocks_faq" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_blocks_faq" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "faq_sets_target_paths" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "faq_sets_faqs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "faq_sets" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "pages_blocks_faq" CASCADE;
  DROP TABLE "_pages_v_blocks_faq" CASCADE;
  DROP TABLE "faq_sets_target_paths" CASCADE;
  DROP TABLE "faq_sets_faqs" CASCADE;
  DROP TABLE "faq_sets" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "faq_sets_id";
  DROP TYPE "public"."enum_faq_sets_kind";`)
}
