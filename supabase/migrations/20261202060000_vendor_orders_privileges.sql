-- But: retirer les privilèges DML hérités du dump sur la vue vendor_orders.
-- Risque: aucun flush DML n'est valide sur une vue avec security_invoker.
-- Impact frontend: les marchands conservent le SELECT nécessaire aux commandes.

REVOKE ALL ON TABLE public.vendor_orders FROM anon, authenticated;
GRANT SELECT ON TABLE public.vendor_orders TO authenticated;
