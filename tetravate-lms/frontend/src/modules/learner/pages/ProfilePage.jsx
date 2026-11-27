import React, { useEffect, useState } from 'react';
import { AlertCircle, Building2, CheckCircle2, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { useAuth } from '../../../hooks/useAuth';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { StatusBadge } from '../components/StatusBadge';
import { ErrorState, LoadingState } from '../components/States';
import { formatDate, initials } from '../utils/format';

export function ProfilePage() {
  const { data, loading, error, refetch, setData } = useLearnerResource(
    () => learnerApi.getProfile(),
    []
  );
  const { refreshUser } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data?.user) {
      setFirstName(data.user.firstName || '');
      setLastName(data.user.lastName || '');
    }
  }, [data?.user?.id]);

  if (loading) {
    return (
      <div className="lr-page">
        <PageHeader title="My Profile" description="Loading your profile." />
        <LoadingState label="Loading profile" rows={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="lr-page">
        <PageHeader title="My Profile" />
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const { user, organization } = data;
  const dirty = firstName.trim() !== (user.firstName || '') || lastName.trim() !== (user.lastName || '');
  const valid = firstName.trim().length > 0 && lastName.trim().length > 0;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!valid || saving) return;

    setSaving(true);
    setSaveError(null);
    setSaved(false);

    try {
      const payload = unwrap(await learnerApi.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      }));
      setData((previous) => ({
        ...previous,
        user: { ...previous.user, ...payload.user },
      }));
      setSaved(true);
      if (refreshUser) {
        await refreshUser();
      }
    } catch (requestError) {
      setSaveError({ message: requestError.message, code: requestError.code });
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setFirstName(user.firstName || '');
    setLastName(user.lastName || '');
    setSaveError(null);
    setSaved(false);
  };

  return (
    <div className="lr-page">
      <PageHeader
        title="My Profile"
        description="Your identity and organization details in this learning workspace."
        actions={<StatusBadge variant="primary" dot>Learner</StatusBadge>}
      />

      <div className="lr-profile-layout">
        <aside className="lr-profile-aside">
          <section className="lr-profile-card">
            <div className="lr-profile-card__avatar" aria-hidden="true">
              {initials(user.firstName, user.lastName)}
            </div>
            <h2 className="lr-profile-card__name">{user.firstName} {user.lastName}</h2>
            <p className="lr-profile-card__role">Learner</p>
            <p className="lr-profile-card__email"><Mail size={14} /> {user.email}</p>

            <div className="lr-profile-card__divider" aria-hidden="true" />

            <dl className="lr-profile-facts">
              <div>
                <dt><Building2 size={14} /> Organization</dt>
                <dd>{organization.name}</dd>
              </div>
              <div>
                <dt><UserRound size={14} /> Member since</dt>
                <dd>{formatDate(user.createdAt)}</dd>
              </div>
            </dl>

            <p className="lr-profile-card__note">
              Profile photos are not supported in this release. Your initials are shown instead.
            </p>
          </section>
        </aside>

        <div className="lr-profile-main">
          <SectionCard
            title="Personal details"
            subtitle="Update how your name appears across the learner workspace."
          >
            {saved ? (
              <div className="lr-alert lr-alert--success" role="status">
                <CheckCircle2 size={17} />
                <span>Your profile has been updated.</span>
              </div>
            ) : null}

            {saveError ? (
              <div className="lr-alert lr-alert--error" role="alert">
                <AlertCircle size={17} />
                <span>{saveError.message}</span>
              </div>
            ) : null}

            <form className="lr-form" onSubmit={handleSubmit} noValidate>
              <div className="lr-form-row">
                <div className="lr-field">
                  <label className="lr-field-label" htmlFor="lr-profile-first">First name</label>
                  <input
                    id="lr-profile-first"
                    className="lr-input"
                    type="text"
                    value={firstName}
                    onChange={(event) => {
                      setFirstName(event.target.value);
                      setSaved(false);
                    }}
                    maxLength={100}
                    required
                    autoComplete="given-name"
                  />
                </div>
                <div className="lr-field">
                  <label className="lr-field-label" htmlFor="lr-profile-last">Last name</label>
                  <input
                    id="lr-profile-last"
                    className="lr-input"
                    type="text"
                    value={lastName}
                    onChange={(event) => {
                      setLastName(event.target.value);
                      setSaved(false);
                    }}
                    maxLength={100}
                    required
                    autoComplete="family-name"
                  />
                </div>
              </div>

              <div className="lr-field">
                <label className="lr-field-label" htmlFor="lr-profile-email">Email address</label>
                <input
                  id="lr-profile-email"
                  className="lr-input"
                  type="email"
                  value={user.email}
                  readOnly
                  disabled
                  aria-describedby="lr-profile-email-help"
                />
                <p className="lr-form-hint" id="lr-profile-email-help">
                  Email is managed by your organization and cannot be changed here.
                </p>
              </div>

              {!valid ? (
                <p className="lr-form-error"><AlertCircle size={14} /> Both first and last name are required.</p>
              ) : null}

              <div className="lr-form-actions">
                <button
                  type="submit"
                  className="lr-btn lr-btn--primary"
                  disabled={!dirty || !valid || saving}
                >
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
                <button
                  type="button"
                  className="lr-btn lr-btn--secondary"
                  onClick={resetForm}
                  disabled={!dirty || saving}
                >
                  Cancel
                </button>
              </div>
            </form>
          </SectionCard>

          <SectionCard title="Account and access" subtitle="Read-only information from your organization account">
            <dl className="lr-detail-list">
              <div>
                <dt>Role</dt>
                <dd>Learner</dd>
              </div>
              <div>
                <dt>Organization</dt>
                <dd>{organization.name} <span className="lr-muted">({organization.slug})</span></dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{user.email}</dd>
              </div>
              <div>
                <dt>Password</dt>
                <dd>
                  Password management is not available from the learner workspace in this release.
                  Contact your organization administrator if you need help with access.
                </dd>
              </div>
            </dl>
            <p className="lr-form-hint">
              <ShieldCheck size={14} /> Your account is scoped to {organization.name}. You cannot see or change
              another learner's data.
            </p>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
