import React from 'react';
import { useAuth } from '../../../../hooks/useAuth';
import { Card, Badge } from '../shared/ui';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatDate() {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function WelcomeSection() {
  const { user, organization } = useAuth();

  const firstName =
    user?.firstName ||
    (user?.email ? user.email.split('@')[0] : 'Instructor');

  return (
    <Card className="inst-dash-welcome">
      <div style={{ minWidth: 0 }}>
        <h2 className="inst-dash-welcome-title">
          {getGreeting()}, {firstName}
        </h2>
        <div className="inst-dash-welcome-sub">
          {organization?.name && <Badge variant="primary">{organization.name}</Badge>}
          <span>Overview of your courses, pending grading, and scheduled classes.</span>
        </div>
      </div>

      <div className="inst-dash-date-pill">{formatDate()}</div>
    </Card>
  );
}
