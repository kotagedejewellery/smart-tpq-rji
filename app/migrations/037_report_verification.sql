-- QR verifikasi rapor: every rapor row carries a random 32-hex token (122 random bits, short enough for a coarse QR); /verifikasi/<token> shows publicly that an approved rapor
-- is genuine and whether a later revision replaced it. The volatile default gives existing rows their own token too.
-- Additive only.
alter table report_card add column if not exists verification_token text not null
  default (replace(gen_random_uuid()::text, '-', ''));
create unique index if not exists report_card_verification_token_idx on report_card (verification_token);
