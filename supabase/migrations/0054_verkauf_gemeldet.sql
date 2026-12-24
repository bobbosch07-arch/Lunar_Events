-- ============================================================
-- Lunar Events — Verkaufsmeldung aufs Handy
--
-- Eine Zahlung wird gern zweimal bestätigt (Webhook und Bestätigungsseite,
-- oft in derselben Sekunde). Der Vermerk hier sorgt dafür, dass jeder Kauf
-- genau einmal gemeldet wird: Wer ihn als Erster setzt, verschickt.
-- ============================================================

begin;

alter table bestellungen
  add column if not exists verkauf_gemeldet_am timestamptz;

-- Alles bisher Bezahlte gilt als gemeldet, sonst käme ein alter Kauf als neuer.
-- Ausnahme BLACK ICE: Diese Käufe werden einmal nachgemeldet (Wunsch Bobbo).
update bestellungen
   set verkauf_gemeldet_am = now()
 where status <> 'offen'
   and verkauf_gemeldet_am is null
   and event_id not in (select id from events where slug = 'black-ice');

commit;
