import toast from 'react-hot-toast';
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Package,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Wrench,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = [
    ['Dashboard', '/dashboard', LayoutDashboard],
    ['Assets', '/assets', Package],
    ['Incidents', '/incidents', Activity],
    ...(user?.role !== 'employee'
      ? [['Maintenance', '/maintenance', Wrench]]
      : []),
  ];
  if (user?.role === 'administrator')
    links.push(
      ['Users', '/users', Users],
      ['Activity Logs', '/activity', Settings],
    );

  const signOut = async () => {
    try {
      await logout();
      navigate('/login');
    } catch {
      toast.error('Unable to sign out. Please try again.');
    }
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <span>AO</span>
          <strong>AssetOps</strong>
          <button className="icon-button close" onClick={() => setOpen(false)}>
            <X />
          </button>
        </div>
        <nav>
          {links.map(([label, path, Icon]) => (
            <NavLink key={path} to={path} onClick={() => setOpen(false)}>
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>
        <button className="sidebar-signout" onClick={signOut}>
          <LogOut /> Sign out
        </button>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <button className="icon-button" onClick={() => setOpen(true)}>
            <Menu />
          </button>
          <div>
            <strong>{user?.name}</strong>
            <small>{user?.role}</small>
          </div>
          <button className="profile-link" onClick={() => navigate('/profile')}>
            Profile
          </button>
        </header>
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
