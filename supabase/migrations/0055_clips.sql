-- Clips im Bildspeicher (25.12.2026)
--
-- Der öffentliche Speicher `events` nahm seit 0006 nur Bilder an. Für die
-- Partyclips unter `events/spalte/` kommt MP4 dazu. Sonst ändert sich
-- nichts: Hochladen dürfen weiter nur dieselben wie bisher, höchstens 10 MB
-- je Datei. SVG bleibt draußen, darin kann Skript stecken.
update storage.buckets
   set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4']
 where id = 'events';

do $$
begin
  if not exists (
    select 1 from storage.buckets
     where id = 'events' and 'video/mp4' = any (allowed_mime_types) and 'image/jpeg' = any (allowed_mime_types)
  ) then
    raise exception 'Speicher events nimmt keine Clips an';
  end if;
end $$;
