import { Card } from '@/shared/ui';

export function MethodologyCard() {
  return (
    <Card title="Математическая модель" subtitle="Основа для диссертационного исследования">
      <div className="stack">
        <p className="muted">Потребность поля за горизонт планирования (FAO-56):</p>
        <div className="formula">{'NIR = max(0, ΣKc·ET₀ − ΣPe − (RAW − Dr₀)⁺)\nd = 10 · A · NIR / Ea   [м³]'}</div>
        <p className="muted">Отклик урожайности на дефицит (Стюарт, FAO-33):</p>
        <div className="formula">
          {'1 − Ya/Ym = Ky · (1 − ETa/ETm)\nYa(x) = Ym · (1 − Ky · D · (1 − x/d))\nD = NIR / ETm,сезон  (доля сезонного ET под риском)'}
        </div>
        <p className="muted">Задача оптимизации (линейная, «непрерывный рюкзак»):</p>
        <div className="formula">{'max Σ pᵢ·Yaᵢ(xᵢ)\ns.t. Σ xᵢ ≤ Q,   0 ≤ xᵢ ≤ dᵢ'}</div>
        <p className="muted">
          Целевая функция линейна по xᵢ, поэтому жадное заполнение полей по убыванию предельной ценности воды
          <b> pᵢ·Ymᵢ·Kyᵢ·Dᵢ / dᵢ </b>(₸/м³) даёт глобальный оптимум (Данциг, 1957). Справедливость распределения оценивается индексом Джейна J = (Σcᵢ)² /
          (n·Σcᵢ²) по обеспеченности cᵢ = xᵢ/dᵢ.
        </p>
      </div>
    </Card>
  );
}
