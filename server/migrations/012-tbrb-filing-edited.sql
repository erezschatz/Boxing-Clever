-- D190 (tasks/tbrb-text-archive.md): a month of the board's text archive is
-- filed as Erez read it in the history tool, where he can correct a line the
-- board misprinted. The log says whether the text filed was his correction
-- (1) or the archive's as it stands (0); a page fetched or pasted is never
-- edited.
ALTER TABLE tbrb_filing ADD COLUMN edited INTEGER NOT NULL DEFAULT 0;
