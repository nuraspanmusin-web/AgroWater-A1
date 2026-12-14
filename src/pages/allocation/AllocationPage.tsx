import { useMemo } from 'react';
import { AllocationWorkspace } from '@/features/allocation';
import { usePermission } from '@/features/auth';
import { useFields } from '@/features/fields';
import { useSettings } from '@/features/settings';
import { useWeather } from '@/features/weather';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function AllocationPage() {
  useDocumentTitle('Распределение воды');
  const settings = useSettings();
  const { fields, status } = useFields();
  const regions = useMemo(() => [...new Set(fields.map((f) => f.region))], [fields]);
  const weather = useWeather(regions, settings.simulationDate);
  const canSave = usePermission('scenarios:save');

  return (
    <>
      <PageHeader
        title="Распределение водных ресурсов"
        description="Оптимизация распределения ограниченного лимита водозабора между полями по модели отклика урожайности на водный дефицит (FAO-33) и сравнение с эвристическими правилами."
      />
      <AllocationWorkspace
        fields={fields}
        fieldsStatus={status}
        weatherByRegion={weather.byRegion}
        weatherStatus={weather.status}
        weatherError={weather.error}
        onRetry={weather.retry}
        simulationDate={settings.simulationDate}
        horizonDays={settings.horizonDays}
        volumeUnit={settings.volumeUnit}
        canSave={canSave}
      />
    </>
  );
}
