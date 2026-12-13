import { useState } from 'react';

const linkGroups = [
  { title: 'WORKSPACE', links: [{ label: 'Overview', page: 'provider-dashboard', icon: 'space_dashboard', roles: ['TOUR_GUIDE', 'BOAT_CAPTAIN'] }, { label: 'Experiences', page: 'provider-experiences', icon: 'explore', roles: ['TOUR_GUIDE', 'BOAT_CAPTAIN'] }, { label: 'Verification', page: 'provider-onboarding', icon: 'verified_user', roles: ['TOUR_GUIDE', 'BOAT_CAPTAIN'] }, { label: 'Admin operations', page: 'admin-dashboard', icon: 'monitoring', roles: ['ADMIN'] }] },
  { title: 'MARKETPLACE', links: [{ label: 'Boats', page: 'boats', icon: 'sailing', roles: ['ADMIN', 'TOUR_GUIDE', 'BOAT_CAPTAIN'] }, { label: 'Tour guides', page: 'guides', icon: 'hiking', roles: ['ADMIN', 'TOUR_GUIDE', 'BOAT_CAPTAIN'] }] },
];

export default function OperationsShell({ role, user, activePage, onNavigate, onLogout, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const roleLabel = role === 'ADMIN' ? 'Administrator' : role === 'BOAT_CAPTAIN' ? 'Boat Captain' : 'Tour Guide';
  const pageTitle = activePage === 'admin-dashboard' ? 'Admin Overview' : activePage === 'provider-experiences' ? 'Experiences' : activePage === 'provider-onboarding' ? 'Verification' : 'Provider Overview';

  return <>
    <div className="ops-main">
    <aside className={`ops-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
      <button type="button" className="ops-brand" onClick={() => onNavigate('landing')}><span className="ops-brand-mark"><span className="material-symbols-outlined">waves</span></span><span>PwaniEco</span></button>
      <nav className="ops-nav" aria-label="Dashboard navigation">
        {linkGroups.map((group) => <div className="ops-nav-group" key={group.title}><p className="ops-nav-title">{group.title}</p>{group.links.filter((link) => link.roles.includes(role)).map((link) => <button type="button" key={link.page} onClick={() => { onNavigate(link.page); setSidebarOpen(false); }} className={`ops-nav-link ${activePage === link.page ? 'active' : ''}`}><span className="material-symbols-outlined" aria-hidden="true">{link.icon}</span><span>{link.label}</span></button>)}</div>)}
      </nav>
      <div className="ops-user"><span className="ops-avatar">{(user?.name || 'P').slice(0, 1).toUpperCase()}</span><span className="ops-user-copy"><strong>{user?.name || roleLabel}</strong><small>{roleLabel}</small></span><button type="button" onClick={onLogout} aria-label="Sign out" title="Sign out" className="ops-logout"><span className="material-symbols-outlined">logout</span></button></div>
    </aside>
    {sidebarOpen && <button type="button" className="ops-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
    <header className="ops-topbar"><button type="button" className="ops-menu-toggle" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}><span className="material-symbols-outlined">menu</span></button><div className="ops-search"><span className="material-symbols-outlined">search</span><input aria-label="Search dashboard" placeholder="Search dashboard..." onKeyDown={(event) => { if (event.key === 'Enter' && event.currentTarget.value.trim()) onNavigate(role === 'ADMIN' ? 'admin-dashboard' : 'provider-experiences'); }} /><kbd>Ctrl K</kbd></div><div className="ops-top-actions"><span className="ops-live"><i /> Live</span><span className="ops-role-chip"><span className="material-symbols-outlined">{role === 'ADMIN' ? 'shield_person' : 'storefront'}</span>{roleLabel}</span><button type="button" onClick={onLogout} className="ops-icon-button" aria-label="Sign out"><span className="material-symbols-outlined">logout</span></button></div></header>
    <div className="ops-breadcrumb"><span>Dashboard</span><span className="material-symbols-outlined">chevron_right</span><strong>{pageTitle}</strong></div>
    </div>
  </>;
}
