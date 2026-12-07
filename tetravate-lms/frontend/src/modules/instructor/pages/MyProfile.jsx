import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Edit2,
  Mail,
  RefreshCw,
  Settings as SettingsIcon,
  Shield,
  X,
} from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { instructorApi } from '../services/instructorApi';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  FormAlert,
  IconButton,
} from '../components/shared/ui';
import { ProfileFormModal } from '../components/analytics/ProfileFormModal';

export function MyProfile() {
  const { refreshUser } = useAuth() || {};
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [banner, setBanner] = useState(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getProfile();
      if (res.success && res.data?.profile) {
        setProfile(res.data.profile);
      } else {
        setError(res.message || 'Failed to load profile.');
      }
    } catch (err) {
      setError(err.message || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const completion = useMemo(() => {
    if (!profile) return { pct: 0, filled: 0, total: 5 };
    const checks = [
      Boolean(profile.firstName?.trim()),
      Boolean(profile.lastName?.trim()),
      Boolean(profile.email?.trim()),
      Boolean(profile.organizationName?.trim()),
      profile.isActive !== undefined && profile.isActive !== null,
    ];
    const filled = checks.filter(Boolean).length;
    return {
      filled,
      total: checks.length,
      pct: Math.round((filled / checks.length) * 100),
    };
  }, [profile]);

  if (loading) {
    return (
      <div className="inst-page">
        <div className="inst-skeleton" style={{ height: 120, borderRadius: 12 }} />
        <div className="inst-skeleton" style={{ height: 200, borderRadius: 12 }} />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="inst-page">
        <Card className="inst-empty-state">
          <FormAlert variant="error">
            <span>{error || 'Profile not found.'}</span>
          </FormAlert>
          <div style={{ marginTop: 12 }}>
            <Button variant="primary" onClick={loadProfile}>
              <RefreshCw size={14} /> Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const initials =
    `${profile.firstName?.[0] || ''}${profile.lastName?.[0] || ''}`.toUpperCase() || 'I';

  return (
    <div className="inst-page">
      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">My Profile</h1>
          <p className="inst-asg-subheading">
            View your instructor account details and keep your display name up to date.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button as={Link} to="/instructor/settings" variant="outline">
            <SettingsIcon size={15} /> Security & Settings
          </Button>
          <Button variant="primary" onClick={() => setEditOpen(true)}>
            <Edit2 size={15} /> Edit Profile
          </Button>
        </div>
      </div>

      {banner && (
        <div className="inst-asg-banner">
          <FormAlert variant={banner.variant}>
            <span>{banner.message}</span>
            <IconButton
              aria-label="Dismiss notification"
              size="sm"
              onClick={() => setBanner(null)}
            >
              <X size={14} />
            </IconButton>
          </FormAlert>
        </div>
      )}

      {/* Profile Overview Card */}
      <Card>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', minWidth: 0, flex: '1 1 240px' }}>
            <div
              className="inst-avatar"
              style={{ width: 60, height: 60, fontSize: 20, flexShrink: 0 }}
            >
              {initials}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: 22,
                    fontWeight: 700,
                    margin: 0,
                  }}
                >
                  {profile.firstName} {profile.lastName}
                </h2>
                <Badge variant="primary">{profile.role}</Badge>
                <Badge variant={profile.isActive !== false ? 'success' : 'error'}>
                  {profile.isActive !== false ? 'Active Account' : 'Inactive'}
                </Badge>
              </div>
              <div className="inst-text-muted" style={{ fontSize: 13, marginTop: 4, overflowWrap: 'anywhere' }}>
                {profile.email} · <span className="inst-mono-id">{profile.id}</span>
              </div>
            </div>
          </div>

          <div style={{ minWidth: 0, flex: '1 1 200px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 12.5,
                marginBottom: 6,
              }}
            >
              <span className="inst-text-muted">Profile Completeness</span>
              <strong>
                {completion.pct}% ({completion.filled}/{completion.total})
              </strong>
            </div>
            <div
              style={{
                height: 8,
                borderRadius: 999,
                backgroundColor: 'var(--color-bg-subtle)',
                border: '1px solid var(--color-border)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${completion.pct}%`,
                  height: '100%',
                  backgroundColor: 'var(--color-success)',
                }}
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Personal & Organization Details */}
      <Card>
        <CardHeader>
          <CardTitle>Personal & Account Information</CardTitle>
          <CardDescription>
            Fields stored on your verified TETRAVATE instructor record.
          </CardDescription>
        </CardHeader>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
            gap: '1.1rem',
          }}
        >
          <div>
            <div className="inst-text-muted" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={13} /> Full Name
            </div>
            <div style={{ fontWeight: 600, marginTop: 4 }}>
              {profile.firstName} {profile.lastName}
            </div>
          </div>

          <div>
            <div className="inst-text-muted" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Mail size={13} /> Email Address
            </div>
            <div style={{ fontWeight: 600, marginTop: 4 }}>{profile.email}</div>
          </div>

          <div>
            <div className="inst-text-muted" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Building2 size={13} /> Organization
            </div>
            <div style={{ fontWeight: 600, marginTop: 4 }}>{profile.organizationName}</div>
          </div>

          <div>
            <div className="inst-text-muted" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Shield size={13} /> Role & Access
            </div>
            <div style={{ fontWeight: 600, marginTop: 4 }}>{profile.role}</div>
          </div>

          <div>
            <div className="inst-text-muted" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Calendar size={13} /> Member Since
            </div>
            <div style={{ fontWeight: 600, marginTop: 4 }}>
              {new Date(profile.createdAt).toLocaleDateString()}
            </div>
          </div>

          <div>
            <div className="inst-text-muted" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Clock size={13} /> Last Updated
            </div>
            <div style={{ fontWeight: 600, marginTop: 4 }}>
              {new Date(profile.updatedAt || profile.createdAt).toLocaleString()}
            </div>
          </div>
        </div>
      </Card>

      {editOpen && (
        <ProfileFormModal
          profile={profile}
          onClose={() => setEditOpen(false)}
          onSave={async (payload) => {
            const res = await instructorApi.updateProfile(payload);
            if (res.success) {
              await Promise.all([loadProfile(), refreshUser ? refreshUser() : Promise.resolve()]);
              setBanner({
                variant: 'success',
                message: 'Profile updated and synchronized across your workspace.',
              });
            }
            return res;
          }}
        />
      )}
    </div>
  );
}
