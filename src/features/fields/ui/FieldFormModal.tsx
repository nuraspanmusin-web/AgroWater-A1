import { useState, type FormEvent } from 'react';
import { SOILS, type Field, type SoilType } from '@/domain/hydrology';
import type { FieldInput } from '@/shared/api';
import { formatNumber } from '@/shared/lib';
import { Button, Modal, SelectInput, TextInput } from '@/shared/ui';
import { options } from './labels';

interface FieldFormModalProps {
  open: boolean;
  initial?: Field;
  defaultDate: string;
  saving: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (input: FieldInput) => void;
}

type FormValues = Omit<FieldInput, 'area' | 'soilMoisture' | 'priority'> & { area: string; soilMoisture: string; priority: string };

const toValues = (f: Field | undefined, date: string): FormValues => ({
  name: f?.name ?? '',
  region: f?.region ?? 'turkestan',
  crop: f?.crop ?? 'cotton',
  soil: f?.soil ?? 'loam',
  irrigation: f?.irrigation ?? 'furrow',
  area: f ? String(f.area) : '',
  plantingDate: f?.plantingDate ?? date,
  soilMoisture: f ? String(f.soilMoisture) : '0.22',
  priority: String(f?.priority ?? 2),
});

export function validateFieldForm(v: FormValues) {
  const soil = SOILS[v.soil as SoilType];
  const area = Number(v.area.replace(',', '.'));
  const moisture = Number(v.soilMoisture.replace(',', '.'));
  return {
    name: v.name.trim().length < 2 ? 'Минимум 2 символа' : undefined,
    area: !(area > 0) ? 'Укажите площадь > 0' : area > 10_000 ? 'Не более 10 000 га' : undefined,
    soilMoisture: !(moisture > 0)
      ? 'Укажите влажность'
      : moisture < soil.wiltingPoint
        ? `Ниже точки завядания (${soil.wiltingPoint})`
        : moisture > soil.fieldCapacity + 0.15
          ? 'Нереалистично высокая влажность'
          : undefined,
    plantingDate: !v.plantingDate ? 'Укажите дату' : undefined,
  };
}

/** Presentational create/edit dialog (controlled form + synchronous validation). */
export function FieldFormModal({ open, initial, defaultDate, saving, serverError, onClose, onSubmit }: FieldFormModalProps) {
  const [values, setValues] = useState<FormValues>(() => toValues(initial, defaultDate));
  const [touched, setTouched] = useState(false);
  const errors = validateFieldForm(values);
  const hasErrors = Object.values(errors).some(Boolean);
  const soil = SOILS[values.soil as SoilType];

  const set = (key: keyof FormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (hasErrors) return;
    onSubmit({
      ...values,
      name: values.name.trim(),
      area: Number(values.area.replace(',', '.')),
      soilMoisture: Number(values.soilMoisture.replace(',', '.')),
      priority: Number(values.priority) as 1 | 2 | 3,
    });
  };

  const err = (k: keyof typeof errors) => (touched ? errors[k] : undefined);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? `Редактирование: ${initial.name}` : 'Новое поле'}
      width={640}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" form="field-form" loading={saving}>
            {initial ? 'Сохранить' : 'Создать поле'}
          </Button>
        </>
      }
    >
      <form id="field-form" className="form-grid" onSubmit={submit} noValidate>
        <TextInput className="span-2" label="Название поля" value={values.name} onChange={set('name')} error={err('name')} />
        <SelectInput label="Регион" value={values.region} onChange={set('region')} options={options.regions} />
        <SelectInput label="Культура" value={values.crop} onChange={set('crop')} options={options.crops} />
        <SelectInput label="Тип почвы" value={values.soil} onChange={set('soil')} options={options.soils} />
        <SelectInput label="Способ полива" value={values.irrigation} onChange={set('irrigation')} options={options.irrigation} />
        <TextInput label="Площадь, га" inputMode="decimal" value={values.area} onChange={set('area')} error={err('area')} />
        <TextInput label="Дата посева" type="date" value={values.plantingDate} onChange={set('plantingDate')} error={err('plantingDate')} />
        <TextInput
          label="Влажность почвы θ, м³/м³"
          inputMode="decimal"
          value={values.soilMoisture}
          onChange={set('soilMoisture')}
          error={err('soilMoisture')}
          hint={`${soil.name}: НВ ${formatNumber(soil.fieldCapacity, 2)}, ВЗ ${formatNumber(soil.wiltingPoint, 2)}`}
        />
        <SelectInput label="Приоритет водопользования" value={values.priority} onChange={set('priority')} options={options.priority} />
        {serverError && (
          <div className="callout callout--warning span-2" role="alert">
            {serverError}
          </div>
        )}
      </form>
    </Modal>
  );
}
