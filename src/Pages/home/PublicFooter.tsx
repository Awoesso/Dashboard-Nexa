const PublicFooter = () => {
  return (
    <footer className="border-t border-[color:var(--vs-color-border-default)] py-[var(--vs-space-8)] text-center text-sm text-[color:var(--vs-color-neutral-600)]">
      <p>© {new Date().getFullYear()} VendorShell. Tous droits réservés.</p>
    </footer>
  )
}

export default PublicFooter