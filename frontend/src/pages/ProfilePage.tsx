import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { updateUser, updatePassword, getErrorMessage } from '../api';

const getInitials = (name: string | null, email: string | null, role: string | null) => {
  const source = (name || '').trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  if (email && email.trim()) {
    return email.trim()[0].toUpperCase();
  }
  if (role && role.trim()) {
    return role.trim()[0].toUpperCase();
  }
  return 'U';
};

const ProfilePage: React.FC = () => {
  const { role, userId, userName, userEmail, setProfileInfo } = useAuth();

  const [name, setName] = useState(userName || '');
  const [email, setEmail] = useState(userEmail || '');
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [detailsSuccess, setDetailsSuccess] = useState('');

  const [pwdEmail, setPwdEmail] = useState(userEmail || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    if (userName && !name) setName(userName);
    if (userEmail && !email) setEmail(userEmail);
    if (userEmail && !pwdEmail) setPwdEmail(userEmail);
  }, [userName, userEmail]);

  const handleUpdateDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    setDetailsError('');
    setDetailsSuccess('');
    setSavingDetails(true);
    try {
      const updated = await updateUser(userId, {
        name: name.trim() || null,
        email: email.trim() || null,
      });
      const nextName = updated?.name ?? name.trim();
      const nextEmail = updated?.email ?? email.trim();
      setProfileInfo({ name: nextName, email: nextEmail });
      setName(nextName);
      setEmail(nextEmail);
      setPwdEmail(nextEmail);
      setDetailsSuccess('Profile details updated successfully.');
    } catch (err: any) {
      setDetailsError(getErrorMessage(err, 'Failed to update profile details'));
    } finally {
      setSavingDetails(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');
    setSavingPassword(true);
    try {
      await updatePassword({
        email: pwdEmail.trim(),
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setPasswordSuccess('Password updated successfully.');
    } catch (err: any) {
      setPasswordError(getErrorMessage(err, 'Failed to update password'));
    } finally {
      setSavingPassword(false);
    }
  };

  const initials = getInitials(userName, userEmail, role);
  const inputClass =
    'w-full rounded-xl bg-ghost border border-jet/15 px-3 py-2 text-sm text-jet placeholder-jet/40 focus:border-twilight focus:outline-none focus:ring-2 focus:ring-twilight/15 transition-all';

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-twilight text-white font-semibold text-lg flex items-center justify-center shrink-0 ring-4 ring-periwinkle">
          {initials}
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-jet tracking-tight">
            {userName || userEmail || 'My Profile'}
          </h2>
          <div className="flex items-center gap-2 mt-1">
            {userEmail && <span className="text-sm text-jet/65">{userEmail}</span>}
            {role && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-periwinkle text-space capitalize">
                {role}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Current Saved Details */}
      <div className="bg-periwinkle/35 rounded-xl border border-periwinkle p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-xs font-medium text-jet/65 uppercase tracking-wider">
            Current Name
          </p>
          <p className="font-medium text-space mt-1">{userName || 'Not set'}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-jet/65 uppercase tracking-wider">
            Current Email
          </p>
          <p className="font-medium text-space mt-1">{userEmail || 'Not set'}</p>
        </div>
      </div>

      {/* Update User Details */}
      <form
        onSubmit={handleUpdateDetails}
        className="bg-white rounded-xl border border-jet/10 p-6 space-y-4 shadow-[0_1px_2px_rgba(30,39,73,0.04)]"
      >
        <div>
          <h3 className="text-base font-semibold text-jet">Update Profile Details</h3>
          <p className="text-xs text-jet/60 mt-0.5">
            Your current details are shown above and pre-filled below.
          </p>
        </div>

        {detailsError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
            {detailsError}
          </div>
        )}
        {detailsSuccess && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-sm text-emerald-700">
            {detailsSuccess}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-jet mb-1">Name</label>
            <input
              type="text"
              className={inputClass}
              placeholder={userName || 'Enter your name'}
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-jet mb-1">Email</label>
            <input
              type="email"
              className={inputClass}
              placeholder={userEmail || 'you@company.com'}
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingDetails}
            className="px-4 py-2 rounded-xl bg-twilight hover:bg-space text-white text-sm font-medium transition-colors disabled:opacity-50"
          >
            {savingDetails ? 'Saving...' : 'Save Details'}
          </button>
        </div>
      </form>

      {/* Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white rounded-xl border border-jet/10 p-6 space-y-4 shadow-[0_1px_2px_rgba(30,39,73,0.04)]"
      >
        <div>
          <h3 className="text-base font-semibold text-jet">Change Password</h3>
          <p className="text-xs text-jet/60 mt-0.5">
            Enter your old password and choose a new password.
          </p>
        </div>

        {passwordError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
            {passwordError}
          </div>
        )}
        {passwordSuccess && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-sm text-emerald-700">
            {passwordSuccess}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-jet mb-1">Account Email</label>
          <input
            type="email"
            className={inputClass}
            placeholder="you@company.com"
            value={pwdEmail}
            onChange={e => setPwdEmail(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-jet mb-1">Old Password</label>
            <input
              type="password"
              className={inputClass}
              placeholder="Enter old password"
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-jet mb-1">New Password</label>
            <input
              type="password"
              className={inputClass}
              placeholder="Enter new password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPassword}
            className="px-4 py-2 rounded-xl bg-twilight hover:bg-space text-white text-sm font-medium transition-colors disabled:opacity-50"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProfilePage;
