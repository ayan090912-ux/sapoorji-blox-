CREATE TABLE profiles (id TEXT PRIMARY KEY, secret TEXT NOT NULL, name TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE ties (a TEXT NOT NULL,b TEXT NOT NULL,sender TEXT NOT NULL,accepted INTEGER DEFAULT 0,PRIMARY KEY(a,b));
--> statement-breakpoint
CREATE TABLE signals (id INTEGER PRIMARY KEY AUTOINCREMENT,src TEXT NOT NULL,dst TEXT NOT NULL,kind TEXT NOT NULL,payload TEXT NOT NULL,stamp INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX signals_dst ON signals(dst,stamp);
