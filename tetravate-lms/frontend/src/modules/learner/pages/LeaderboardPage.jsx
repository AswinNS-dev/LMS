import React, { useEffect, useState } from 'react';
import { EyeOff, Info, Trophy } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { FormModal } from '../components/FormModal';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';

const PERIODS = [
  { value: 'WEEKLY', label: 'This week' },
  { value: 'MONTHLY', label: 'This month' },
  { value: 'ALL_TIME', label: 'All time' },
];

const BREAKDOWN_LABEL = {
  lessons: 'Lessons',
  courses: 'Courses',
  assessments: 'Assessments',
  studySessions: 'Study minutes',
  practice: 'Practice',
  achievements: 'Badges',
};

export function LeaderboardPage() {
  const [period, setPeriod] = useState('WEEKLY');
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getLeaderboard({ period }).then(unwrap),
    [period]
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState({ isEnabled: false, displayMode: 'NAME', displayName: '' });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    if (data?.settings) setSettings(data.settings);
  }, [data]);

  const saveSettings = async () => {
    setBusy(true);
    setFormError(null);
    try {
      unwrap(await learnerApi.updateLeaderboardSettings(settings));
      setSettingsOpen(false);
      refetch();
    } catch (saveError) {
      setFormError(saveError.message);
    } finally {
      setBusy(false);
    }
  };

  const entries = data?.entries || [];

  return (
    <div className="lr-page">
      <PageHeader
        eyebrow="Leaderboard"
        title="Learn alongside your cohort"
        description="Ranking is optional. It rewards real learning activity, never logins or clicks."
        actions={
          <button type="button" className="lr-btn lr-btn--secondary" onClick={() => { setFormError(null); setSettingsOpen(true); }}>
            <EyeOff size={15} /> Privacy settings
          </button>
        }
      />

      {data && !data.settings?.isEnabled ? (
        <div className="lr-alert lr-alert--info" role="status">
          <Info size={16} /> You are not participating in the leaderboard. Enable it in privacy settings to see your rank; other learners never see your surname or email.
        </div>
      ) : null}

      <div className="lr-toolbar">
        <div className="lr-filter-tabs" role="tablist" aria-label="Leaderboard period">
          {PERIODS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={period === item.value}
              className={'lr-filter-tab' + (period === item.value ? ' is-active' : '')}
              onClick={() => setPeriod(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
        {data?.participantCount !== undefined ? (
          <span className="lr-count-pill">{data.participantCount} participants</span>
        ) : null}
      </div>

      {data?.self ? (
        <div className="lr-self-rank">
          <span className="lr-self-rank__position">#{data.self.rank}</span>
          <span>
            <strong>{data.self.displayName}</strong>
            <span className="lr-muted"> · {data.self.score} points</span>
          </span>
          {data.self.rank <= 3 ? <Trophy size={18} /> : null}
        </div>
      ) : null}

      {loading ? (
        <LoadingState label="Loading leaderboard" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : entries.length ? (
        <SectionCard title="Ranking" subtitle="Only learners who opted in appear here">
          <div className="lr-table-wrap">
            <table className="lr-table">
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Learner</th>
                  <th scope="col">Score</th>
                  <th scope="col" className="lr-table__hide-sm">Breakdown</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.learnerId} className={entry.isSelf ? 'is-self' : ''}>
                    <td><span className={'lr-rank' + (entry.rank <= 3 ? ' lr-rank--top' : '')}>{entry.rank}</span></td>
                    <td>{entry.displayName}{entry.isSelf ? <span className="lr-badge lr-badge--info lr-ml-sm">You</span> : null}</td>
                    <td><strong>{entry.score}</strong></td>
                    <td className="lr-table__hide-sm lr-muted lr-text-sm">
                      {Object.entries(entry.breakdown || {})
                        .filter(([, value]) => Number(value) > 0)
                        .map(([key, value]) => (BREAKDOWN_LABEL[key] || key) + ': ' + value)
                        .join(' · ') || 'No activity yet'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.scoreExplanation ? <p className="lr-muted lr-text-sm">{data.scoreExplanation}</p> : null}
        </SectionCard>
      ) : (
        <SectionCard>
          <EmptyState
            icon={Trophy}
            title="No ranked learners yet"
            description="When learners opt in and start learning, the ranking appears here."
          />
        </SectionCard>
      )}

      <FormModal
        open={settingsOpen}
        title="Leaderboard privacy"
        description="You control whether your name appears. Email addresses are never shown."
        submitLabel="Save settings"
        busy={busy}
        error={formError}
        onCancel={() => setSettingsOpen(false)}
        onSubmit={saveSettings}
      >
        <label className="lr-check">
          <input
            type="checkbox"
            checked={settings.isEnabled}
            onChange={(event) => setSettings((previous) => ({ ...previous, isEnabled: event.target.checked }))}
          />
          Show me on the leaderboard
        </label>
        <div className="lr-field">
          <label className="lr-label" htmlFor="leaderboard-mode">Display name</label>
          <select
            id="leaderboard-mode"
            className="lr-select"
            value={settings.displayMode}
            onChange={(event) => setSettings((previous) => ({ ...previous, displayMode: event.target.value }))}
          >
            <option value="NAME">First name and last initial</option>
            <option value="ANONYMOUS">Anonymous learner</option>
            <option value="CUSTOM">Custom display name</option>
          </select>
        </div>
        {settings.displayMode === 'CUSTOM' ? (
          <div className="lr-field">
            <label className="lr-label" htmlFor="leaderboard-name">Custom display name</label>
            <input
              id="leaderboard-name"
              className="lr-input"
              maxLength={40}
              value={settings.displayName || ''}
              onChange={(event) => setSettings((previous) => ({ ...previous, displayName: event.target.value }))}
            />
          </div>
        ) : null}
        <p className="lr-muted lr-text-sm">
          Turning this off hides you from the ranking immediately. Your badges and streaks are never affected.
        </p>
      </FormModal>
    </div>
  );
}
