-- D172 (task 12): a TBRB name Erez has marked as no fighter of his, hidden
-- from the linking page's list. Only the mark: the name's ranking rows in
-- tbrb_snapshot stay as stored, so linking it later still finds them.
-- Unhiding a name, or linking it, deletes its row here.
CREATE TABLE tbrb_hidden_name (
  name TEXT PRIMARY KEY
);
