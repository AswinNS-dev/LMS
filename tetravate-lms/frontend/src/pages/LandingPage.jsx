import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const ROLE_HOME = {
  PLATFORM_ADMIN: '/platform-admin/dashboard',
  ORG_ADMIN: '/organization/dashboard',
  INSTRUCTOR: '/instructor',
  LEARNER: '/learner/dashboard',
};

export function LandingPage() {
  const { user, organization, loading } = useAuth();

  // Keep authenticated users inside their role workspace (prevents Back button from dropping to /#modules)
  if (!loading && user && ROLE_HOME[user.role]) {
    return <Navigate to={ROLE_HOME[user.role]} replace />;
  }

  const workspacePath = user ? ROLE_HOME[user.role] || '/' : '/login';

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-card">
        <div className="hero-grid">
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.32rem 0.8rem',
                borderRadius: '9999px',
                background: 'rgba(255, 255, 255, 0.14)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                fontSize: '0.78rem',
                fontWeight: 600,
                marginBottom: '1.25rem',
              }}
            >
              <Sparkles size={14} />
              <span>Enterprise Learning Management System</span>
            </div>

            <h1
              style={{
                fontSize: 'clamp(1.75rem, 3.6vw, 2.75rem)',
                fontWeight: 700,
                lineHeight: 1.16,
                letterSpacing: '-0.025em',
                color: '#FFFFFF',
                marginBottom: '1rem',
              }}
            >
              Empower your workforce with structured, measurable learning.
            </h1>

            <p
              style={{
                fontSize: '1rem',
                lineHeight: 1.65,
                color: 'rgba(255, 255, 255, 0.9)',
                marginBottom: '1.85rem',
                maxWidth: '560px',
              }}
            >
              Deliver interactive courses, run graded assessments, issue verified certificates, and
              manage cohorts across isolated organization workspaces—all from one unified platform.
            </p>

            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', alignItems: 'center' }}>
              {user ? (
                <Link
                  to={workspacePath}
                  className="btn"
                  style={{
                    background: '#FFFFFF',
                    color: 'var(--color-brand-dark)',
                    fontWeight: 600,
                    padding: '0.7rem 1.35rem',
                  }}
                >
                  <span>Go to My Workspace</span>
                  <ArrowRight size={16} />
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="btn"
                  style={{
                    background: '#FFFFFF',
                    color: 'var(--color-brand-dark)',
                    fontWeight: 600,
                    padding: '0.7rem 1.35rem',
                  }}
                >
                  <span>Sign In / Get Started</span>
                  <ArrowRight size={16} />
                </Link>
              )}
            </div>

            {user && organization && (
              <div
                style={{
                  marginTop: '1.5rem',
                  paddingTop: '1rem',
                  borderTop: '1px solid rgba(255, 255, 255, 0.18)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.85rem',
                  color: 'rgba(255, 255, 255, 0.92)',
                }}
              >
                <CheckCircle2 size={16} />
                <span>
                  Signed in as <strong>{user.firstName} {user.lastName}</strong> •{' '}
                  {organization.name}
                </span>
              </div>
            )}
          </div>

          {/* Right Highlight Panel */}
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '0.875rem',
              padding: '1.5rem',
            }}
          >
            <div
              style={{
                fontSize: '0.78rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'rgba(255, 255, 255, 0.82)',
                marginBottom: '1rem',
              }}
            >
              Why Organizations Choose TETRAVATE
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
                <div style={{ padding: '0.5rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.16)', flexShrink: 0 }}>
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>Role-Based Access & Tenant Isolation</div>
                  <div style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.82)' }}>
                    Every user automatically enters their tailored workspace upon sign-in.
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
                <div style={{ padding: '0.5rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.16)', flexShrink: 0 }}>
                  <BookOpen size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>Structured Curriculum & Assessments</div>
                  <div style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.82)' }}>
                    Video, document, and text lessons paired with timed quizzes and assignments.
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
                <div style={{ padding: '0.5rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.16)', flexShrink: 0 }}>
                  <Award size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>Progress Tracking & Certifications</div>
                  <div style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.82)' }}>
                    Real-time completion analytics, attendance logs, and automated certificates.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="grid-3" style={{ marginBottom: '2.75rem' }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.65rem' }}>
            <div style={{ padding: '0.55rem', borderRadius: '0.5rem', background: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
              <Users size={20} />
            </div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Cohort & Batch Management</h3>
          </div>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', lineHeight: 1.55 }}>
            Organize learners into batches, assign instructors, schedule live sessions, and track attendance effortlessly.
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.65rem' }}>
            <div style={{ padding: '0.55rem', borderRadius: '0.5rem', background: 'var(--color-success-soft)', color: 'var(--color-success)' }}>
              <BarChart3 size={20} />
            </div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Actionable Learning Analytics</h3>
          </div>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', lineHeight: 1.55 }}>
            Monitor course completion, assessment pass rates, and engagement trends across teams and departments.
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.65rem' }}>
            <div style={{ padding: '0.55rem', borderRadius: '0.5rem', background: 'var(--color-info-soft)', color: 'var(--color-info)' }}>
              <Layers size={20} />
            </div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Built for Multi-Tenant Scale</h3>
          </div>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', lineHeight: 1.55 }}>
            Dedicated organization isolation, white-label theming, and subscription controls for enterprise academies.
          </p>
        </div>
      </section>

      {/* How It Works */}
      <section style={{ marginBottom: '2.75rem' }}>
        <div style={{ marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            How TETRAVATE LMS Works
          </h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            Launch your organization&apos;s training program in three simple steps.
          </p>
        </div>

        <div className="grid-3">
          {[
            {
              step: '01',
              title: 'Set Up Your Organization',
              desc: 'Register your workspace, configure branding, and invite administrators and instructors.',
            },
            {
              step: '02',
              title: 'Publish Courses & Cohorts',
              desc: 'Structure lessons, assignments, and timed assessments, then enroll learners into batches.',
            },
            {
              step: '03',
              title: 'Track Progress & Certify',
              desc: 'Monitor completion metrics, grade submissions, and issue verified certificates.',
            },
          ].map((item) => (
            <div key={item.step} className="card">
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: 'var(--color-primary)',
                  marginBottom: '0.5rem',
                }}
              >
                STEP {item.step}
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.4rem' }}>{item.title}</h3>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', lineHeight: 1.55 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      {!user && (
        <section
          className="card"
          style={{
            textAlign: 'center',
            padding: '2.5rem 1.5rem',
            background: 'var(--color-bg-subtle)',
          }}
        >
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>
            Ready to launch your organization&apos;s learning academy?
          </h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem', maxWidth: '540px', margin: '0 auto 1.5rem' }}>
            Sign in to your existing workspace or register a new organization in seconds.
          </p>
          <div style={{ display: 'flex', gap: '0.85rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/login" className="btn btn-primary">
              Sign In <ArrowRight size={15} />
            </Link>
            <Link to="/register" className="btn btn-secondary">
              Register Organization
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

export default LandingPage;
