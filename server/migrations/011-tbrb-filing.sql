-- Task 13: every page the history tool filed, so Erez can see which dates
-- of the gap he has walked. A filed page stores only the classes whose list
-- changed, and nothing at all when it repeats the list before it, so the
-- stored lists cannot say which pages were filed; this log does. One row per
-- filing: the date it was filed under, the address it was read from (null
-- when pasted), how many classes' lists it stored, took away from that date
-- and dropped as later copies, how many bout ranks it changed, and when.
-- The daily run is not logged here.
CREATE TABLE tbrb_filing (
  id INTEGER PRIMARY KEY,
  snapshot_date TEXT NOT NULL,
  source TEXT,
  stored INTEGER NOT NULL,
  removed INTEGER NOT NULL,
  dropped INTEGER NOT NULL,
  reread INTEGER NOT NULL,
  filed_at TEXT NOT NULL
);
