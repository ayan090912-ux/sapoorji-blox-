CREATE TABLE "players" (
 "id" TEXT PRIMARY KEY NOT NULL,
 "key" TEXT NOT NULL,
 "name" TEXT NOT NULL,
 "x" REAL NOT NULL,
 "z" REAL NOT NULL,
 "angle" REAL NOT NULL,
 "color" TEXT NOT NULL,
 "walking" INTEGER NOT NULL DEFAULT 0,
 "jump" REAL NOT NULL DEFAULT 0,
 "wave" INTEGER NOT NULL DEFAULT 0,
 "seen_at" INTEGER NOT NULL,
 "last_message" INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX "players_seen" ON "players" ("seen_at");
--> statement-breakpoint
CREATE TABLE "messages" (
 "id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
 "player" TEXT NOT NULL,
 "name" TEXT NOT NULL,
 "body" TEXT NOT NULL,
 "created_at" INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX "messages_created" ON "messages" ("created_at");
