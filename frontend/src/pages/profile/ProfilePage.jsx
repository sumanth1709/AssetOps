import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Field } from '../../components/common/UI';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState({
    name: user?.name || '',
    department: user?.department || '',
    phone: user?.phone || '',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const saveProfile = async (event) => {
    event.preventDefault();
    try {
      const { data } = await api.patch('/auth/profile', profile);
      setUser(data.data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update profile');
    }
  };
  const changePassword = async (event) => {
    event.preventDefault();
    try {
      await api.patch('/auth/change-password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      toast.success('Password changed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to change password');
    }
  };
  return (
    <div className="page narrow">
      <div className="page-heading">
        <div>
          <h1>User profile</h1>
          <p>Manage your account details and password</p>
        </div>
      </div>
      <form className="panel form-grid" onSubmit={saveProfile}>
        <h2>Profile details</h2>
        <p>
          Account role: <strong>{user?.role}</strong>
        </p>
        <Field label="Name">
          <input
            required
            value={profile.name}
            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
          />
        </Field>
        <Field label="Department">
          <input
            value={profile.department}
            onChange={(e) =>
              setProfile({ ...profile, department: e.target.value })
            }
          />
        </Field>
        <Field label="Phone">
          <input
            value={profile.phone}
            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
          />
        </Field>
        <button className="button primary">Save profile</button>
      </form>
      <form className="panel form-grid" onSubmit={changePassword}>
        <h2>Change password</h2>
        <Field label="Current password">
          <input
            required
            type="password"
            value={passwords.currentPassword}
            onChange={(e) =>
              setPasswords({ ...passwords, currentPassword: e.target.value })
            }
          />
        </Field>
        <Field label="New password">
          <input
            required
            type="password"
            value={passwords.newPassword}
            onChange={(e) =>
              setPasswords({ ...passwords, newPassword: e.target.value })
            }
          />
        </Field>
        <button className="button primary">Change password</button>
      </form>
    </div>
  );
}
