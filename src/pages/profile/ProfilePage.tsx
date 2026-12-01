import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../hooks/useApp';
import { useGamification } from '../../hooks/useGamification';
import { User, Mail, Phone, Camera, Edit, Save, X, RotateCcw, Shield } from 'lucide-react';
import { AnimatedFade } from '../../components/ui/animations';
import { toast } from 'sonner';
import { DEFAULT_PROFILE, loadProfile, saveProfile, resetProfile, validateProfile, type Profile } from '../../utils/settingsStore';
import { deleteRecord, getRecord, putRecords } from '../../services/storage/database';

const inputClass =
  'w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500';

const ProfilePage: React.FC = () => {
  const { user } = useApp();
  const { userStats } = useGamification();
  const [savedProfile, setSavedProfile] = useState<Profile>(() => loadProfile());
  const [draft, setDraft] = useState<Profile>(() => loadProfile());
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Profile, string>>>({});
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState('');
  const avatarUrlRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    getRecord<{ id: string; blob: Blob }>('avatars', 'profile').then((record) => {
      if (active && record?.blob) {
        const url = URL.createObjectURL(record.blob);
        avatarUrlRef.current = url;
        setAvatarUrl(url);
      }
    }).catch(() => {
      if (active) setAvatarError('Could not load the saved avatar.');
    });
    return () => {
      active = false;
      if (avatarUrlRef.current) URL.revokeObjectURL(avatarUrlRef.current);
    };
  }, []);

  const cancel = () => {
    setDraft(savedProfile);
    setErrors({});
    setEditing(false);
  };
  const reset = () => {
    resetProfile();
    void deleteRecord('avatars', 'profile').catch(() => undefined);
    if (avatarUrlRef.current) {
      URL.revokeObjectURL(avatarUrlRef.current);
      avatarUrlRef.current = null;
    }
    setAvatarUrl(null);
    setAvatarError('');
    const def = { ...DEFAULT_PROFILE };
    setSavedProfile(def);
    setDraft(def);
    setErrors({});
    setEditing(false);
    toast.success('Profile reset to demo defaults');
  };
  const save = () => {
    const nextErrors = validateProfile(draft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    saveProfile(draft);
    setSavedProfile(draft);
    setEditing(false);
    toast.success('Profile saved', { description: 'Stored locally in this browser (demo — not a real account).' });
  };

  const chooseAvatar = async (file: File | undefined) => {
    setAvatarError('');
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setAvatarError('Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError('Avatar image must be 2 MB or smaller.');
      return;
    }
    try {
      await putRecords('avatars', [{ id: 'profile', blob: file }]);
      if (avatarUrlRef.current) URL.revokeObjectURL(avatarUrlRef.current);
      const url = URL.createObjectURL(file);
      avatarUrlRef.current = url;
      setAvatarUrl(url);
      toast.success('Avatar updated', { description: 'Saved locally in IndexedDB.' });
    } catch {
      setAvatarError('Could not save the avatar locally.');
    }
  };

  const removeAvatar = async () => {
    try {
      await deleteRecord('avatars', 'profile');
      if (avatarUrlRef.current) {
        URL.revokeObjectURL(avatarUrlRef.current);
        avatarUrlRef.current = null;
      }
      setAvatarUrl(null);
      setAvatarError('');
      toast.success('Avatar removed');
    } catch {
      setAvatarError('Could not remove the avatar.');
    }
  };

  const field = (key: keyof Profile, label: string, type = 'text', placeholder = '') => (
    <div>
      <label htmlFor={`profile-${key}`} className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
        {label}
      </label>
      <input
        id={`profile-${key}`}
        type={type}
        placeholder={placeholder}
        value={draft[key]}
        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
        aria-invalid={errors[key] ? 'true' : undefined}
        aria-describedby={errors[key] ? `err-${key}` : undefined}
        className={inputClass}
      />
      {errors[key] && (
        <p id={`err-${key}`} role="alert" className="mt-1 text-xs text-danger-600 dark:text-danger-400">
          {errors[key]}
        </p>
      )}
    </div>
  );

  return (
    <AnimatedFade>
      <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">Profile</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">
              Editable demo profile — saved locally in this browser.
            </p>
          </div>
          {!editing ? (
            <button onClick={() => setEditing(true)} className="w-full md:w-auto px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 inline-flex items-center justify-center gap-2">
              <Edit className="w-4 h-4" aria-hidden="true" /> Edit profile
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button onClick={save} className="flex-1 md:flex-none px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 inline-flex items-center justify-center gap-2">
                <Save className="w-4 h-4" aria-hidden="true" /> Save
              </button>
              <button onClick={cancel} className="flex-1 md:flex-none px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 inline-flex items-center justify-center gap-2">
                <X className="w-4 h-4" aria-hidden="true" /> Cancel
              </button>
              <button onClick={reset} className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800" title="Reset to defaults">
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="relative mx-auto sm:mx-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt={`${savedProfile.name} avatar`} className="h-20 w-20 rounded-full object-cover" />
              ) : (
                <div className="w-20 h-20 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white text-xl font-bold">
                  {savedProfile.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                </div>
              )}
              <input
                id="profile-avatar-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label="Upload profile avatar"
                className="sr-only"
                onChange={(event) => void chooseAvatar(event.target.files?.[0])}
              />
              <button
                type="button"
                aria-label="Change profile photo"
                className="absolute bottom-0 right-0 w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center hover:bg-primary-700"
                onClick={() => document.getElementById('profile-avatar-input')?.click()}
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>
            {(avatarUrl || avatarError) && (
              <div className="text-center sm:text-left">
                {avatarUrl && (
                  <button type="button" onClick={() => void removeAvatar()} className="text-sm font-medium text-danger-600 hover:underline dark:text-danger-400">
                    Remove avatar
                  </button>
                )}
                {avatarError && <p role="alert" className="mt-1 text-sm text-danger-600 dark:text-danger-400">{avatarError}</p>}
              </div>
            )}
            <div className="text-center sm:text-left">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">{savedProfile.name}</h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1 capitalize">{user?.role || 'admin'} · {savedProfile.department}</p>
              <span className="inline-block mt-2 px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">Role managed by demo account</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Personal information</h3>
          {editing ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {field('name', 'Full name', 'text', 'Your name')}
              {field('email', 'Email', 'email', 'you@example.com')}
              {field('phone', 'Phone', 'tel', '0300-1234567')}
              {field('department', 'Department')}
            </div>
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <li className="flex items-center gap-2 text-gray-700 dark:text-gray-300"><User className="w-4 h-4 text-gray-400" aria-hidden="true" /> {savedProfile.name}</li>
              <li className="flex items-center gap-2 text-gray-700 dark:text-gray-300"><Mail className="w-4 h-4 text-gray-400" aria-hidden="true" /> {savedProfile.email}</li>
              <li className="flex items-center gap-2 text-gray-700 dark:text-gray-300"><Phone className="w-4 h-4 text-gray-400" aria-hidden="true" /> {savedProfile.phone || '—'}</li>
              <li className="flex items-center gap-2 text-gray-700 dark:text-gray-300"><Shield className="w-4 h-4 text-gray-400" aria-hidden="true" /> {savedProfile.department}</li>
            </ul>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Quick stats</h3>
            <dl className="grid grid-cols-3 gap-3 text-center">
              <div><dt className="text-xs text-gray-600 dark:text-gray-400">Level</dt><dd className="text-2xl font-bold text-gray-900 dark:text-gray-100">{userStats.level}</dd></div>
              <div><dt className="text-xs text-gray-600 dark:text-gray-400">Points</dt><dd className="text-2xl font-bold text-primary-600">{userStats.points}</dd></div>
              <div><dt className="text-xs text-gray-600 dark:text-gray-400">Streak</dt><dd className="text-2xl font-bold text-orange-600 dark:text-orange-400">{userStats.streak}</dd></div>
            </dl>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Security</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              This is a front-end demo: password changes, sessions, and two-factor authentication are not implemented and no real account is modified.
            </p>
          </div>
        </div>
      </div>
    </AnimatedFade>
  );
};

export default ProfilePage;