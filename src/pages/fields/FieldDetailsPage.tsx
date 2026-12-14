import { ArrowLeft } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { computeFieldDemand } from '@/domain/hydrology';
import { useAuth, usePermission } from '@/features/auth';
import { FieldDetailsContainer, useField, useFields } from '@/features/fields';
import { useSettings } from '@/features/settings';
import { PlanTaskButton, TaskBoardContainer } from '@/features/tasks';
import { useWeather } from '@/features/weather';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function FieldDetailsPage() {
  const { fieldId = '' } = useParams();
  const field = useField(fieldId);
  const { fields } = useFields();
  const { user } = useAuth();
  const settings = useSettings();
  const canEditFields = usePermission('fields:edit');
  const canEditTasks = usePermission('tasks:edit');
  useDocumentTitle(field?.name ?? 'Поле');

  const regions = useMemo(() => (field ? [field.region] : []), [field]);
  const weather = useWeather(regions, settings.simulationDate);
  const fieldWeather = field ? weather.byRegion[field.region] : undefined;
  const fieldOptions = useMemo(() => fields.map((f) => ({ value: f.id, label: f.name })), [fields]);

  // Pre-fill the irrigation task with the model's recommended volume (cross-feature composition).
  const suggestedVolume = useMemo(() => {
    if (!field || !fieldWeather) return undefined;
    const d = computeFieldDemand(field, fieldWeather.days.filter((x) => x.forecast).slice(0, settings.horizonDays), fieldWeather.latitude);
    return Math.round(d.volume / 100) * 100 || undefined;
  }, [field, fieldWeather, settings.horizonDays]);

  return (
    <>
      <PageHeader
        title={field?.name ?? 'Поле'}
        description={
          <Link to="/fields" className="row">
            <ArrowLeft size={14} /> К реестру полей
          </Link>
        }
      />
      <div className="stack">
        <FieldDetailsContainer
          fieldId={fieldId}
          simulationDate={settings.simulationDate}
          horizonDays={settings.horizonDays}
          volumeUnit={settings.volumeUnit}
          weather={fieldWeather}
          weatherStatus={weather.status}
          weatherError={weather.error}
          onRetryWeather={weather.retry}
          canEdit={canEditFields}
          actions={
            field && canEditTasks ? (
              <PlanTaskButton
                field={{ id: field.id, name: field.name }}
                preset={{ title: `Полив: ${field.name}`, volume: suggestedVolume }}
                today={settings.simulationDate}
                currentUserName={user?.name ?? ''}
              />
            ) : undefined
          }
        />
        {field && (
          <TaskBoardContainer
            fieldOptions={fieldOptions}
            fieldFilter={field.id}
            today={settings.simulationDate}
            volumeUnit={settings.volumeUnit}
            canEdit={canEditTasks}
            currentUserName={user?.name ?? ''}
          />
        )}
      </div>
    </>
  );
}
