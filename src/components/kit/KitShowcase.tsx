'use client'

import {
  Building2,
  CalendarDays,
  CircleAlert,
  Droplets,
  HeartHandshake,
  ListChecks,
  Luggage,
  MapPin,
  MessageCircleQuestionMark,
  NotebookPen,
  Share,
  SquarePlus,
  Ticket,
  TriangleAlert,
  UsersRound,
  WifiOff,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { EggFigure } from '../egg/EggFigure'
import { EggProgress } from '../egg/EggProgress'
import { mockPostpartumRedFlags, mockRedFlags } from '../mock'
import { RedFlagCard } from '../safety/RedFlagCard'
import { Logo } from '../shell/Logo'
import { MATERNITY_PHONE_KEY } from '../shell/phone'
import { UrgentButton } from '../shell/UrgentButton'
import { BentoCard, BentoGrid, BentoPanel } from '../ui/Bento'
import { DateLeaf } from '../ui/DateLeaf'
import { ShortcutTile, ShortcutTiles } from '../ui/ShortcutTile'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardLink,
  Checkbox,
  Chip,
  ChipGroup,
  CountUp,
  Curtain,
  EmptyState,
  HeroHeader,
  IconButton,
  Input,
  ListGroup,
  ListRow,
  Notice,
  Path,
  ProgressWeek,
  RadioGroup,
  Ring,
  SectionTitle,
  SegmentedControl,
  Sheet,
  Skeleton,
  SkeletonList,
  StatTile,
  StatTiles,
  Stepper,
  Switch,
  Tag,
  Textarea,
} from '../ui'

/** Раздел витрины: заголовок Unbounded без иконки и надзаголовка, тонкая линия сверху. */
function Section({
  id,
  title,
  description,
  children,
}: {
  id: string
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-5 border-t border-line pt-8">
      <SectionTitle id={id} size="lg" description={description}>
        {title}
      </SectionTitle>
      {children}
    </section>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-caption text-ink-muted">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  )
}

/** Образец цвета: заливка + имя + hex + контраст. Hex и контрасты — светлая тема (см. art-direction-v4.md). */
function Swatch({
  className,
  name,
  hex,
  note,
}: {
  className: string
  name: string
  hex: string
  note: string
}) {
  return (
    <li className="flex flex-col gap-2">
      <span
        aria-hidden="true"
        className={`block h-16 rounded-md ring-1 ring-line ring-inset ${className}`}
      />
      <span className="flex flex-col">
        <span className="text-body-sm font-semibold text-ink">{name}</span>
        <span className="text-caption text-ink-muted tabular-nums">{hex}</span>
        <span className="text-caption text-ink-muted">{note}</span>
      </span>
    </li>
  )
}

const pregnancyMilestones = [
  { at: 13 / 40, label: '13 нед' },
  { at: 27 / 40, label: '27 нед' },
  { at: 33 / 40, label: 'Экскурсия' },
  { at: 1, label: 'ПДР', placement: 'above' as const },
]

const podborSteps = [
  'Район',
  'Партнёрские роды',
  'Совместное пребывание',
  'Направление',
  'Результат',
]
const filters = ['Отдам', 'Нужно', 'Обмен', 'Рядом со мной']

/** «Мои 14 дней»: сколько дел отмечено в день (пример данных витрины). */
const fourteen = [2, 3, 1, 0, 3, 2, 2, 1, 3, 3, 0, 2, 3, 1]

export function KitShowcase() {
  const [quiet, setQuiet] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [step, setStep] = useState(1)
  const [selected, setSelected] = useState<string[]>(['Отдам'])
  const [loading, setLoading] = useState(false)
  const [savedPhone, setSavedPhone] = useState<boolean | null>(null)
  const [replay, setReplay] = useState(0)

  const toggleQuiet = () => {
    const next = !quiet
    document.documentElement.classList.toggle('quiet', next)
    setQuiet(next)
  }

  const togglePhone = () => {
    const has = window.localStorage.getItem(MATERNITY_PHONE_KEY) !== null
    if (has) window.localStorage.removeItem(MATERNITY_PHONE_KEY)
    else
      window.localStorage.setItem(
        MATERNITY_PHONE_KEY,
        JSON.stringify({ name: 'Областной перинатальный центр', phone: '+7 351 000-00-01' }),
      )
    setSavedPhone(!has)
  }

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-4 pt-2">
        <h1 className="font-display text-display-lg font-semibold text-ink">UI-кит</h1>
        <p className="max-w-[52ch] text-body text-ink-muted">
          Компоненты v4 «Тропинка». Красный встречается только в «Срочно» и «Красных флагах». Тема
          меняется в профиле (cookie mr-theme).
        </p>
        <Card tone="sunken" className="flex flex-col gap-2">
          <Checkbox
            label="Тихий режим"
            description="Графитовая палитра, тропинки, недели и яичка нет. «Срочно» не меняется."
            checked={quiet}
            onChange={toggleQuiet}
          />
          <Button variant="secondary" onClick={togglePhone}>
            {savedPhone
              ? 'Убрать телефон роддома из «Срочно»'
              : 'Сохранить телефон роддома для «Срочно»'}
          </Button>
        </Card>
      </header>

      <Section
        id="kit-path"
        title="Тропинка"
        description="Главный элемент приложения. Линия прорисовывается один раз при открытии экрана, яичко приходит в свою точку."
      >
        <Card tone="inverse" padding="lg" className="flex flex-col gap-2 rounded-xl">
          <p className="text-body-sm text-on-inverse-muted">Ваш путь до ПДР</p>
          <p className="font-display text-display font-semibold text-on-inverse">
            <CountUp key={`w-${replay}`} value={25} /> неделя
          </p>
          <Path
            key={`p-${replay}`}
            tone="plum"
            progress={(24 * 7 + 3) / 280}
            label="Путь до ПДР: 25 неделя из 40. Впереди экскурсия в роддом и ПДР."
            milestones={pregnancyMilestones}
            marker={<EggFigure stage="whole" className="h-12 w-auto" />}
          />
        </Card>
        <Button variant="ghost" onClick={() => setReplay((n) => n + 1)}>
          Повторить анимацию
        </Button>
        <Row label="На овсе, после родов: голубая линия и птенчик">
          <div className="w-full">
            <Path
              stage="postpartum"
              shape="arc"
              progress={12 / 40}
              label="После родов: 12 неделя из 40."
              milestones={[
                { at: 10 / 40, label: '10' },
                { at: 20 / 40, label: '20' },
                { at: 30 / 40, label: '30' },
                { at: 1, label: '40 нед' },
              ]}
              marker={<EggFigure stage="chick" className="h-12 w-auto" animate={false} />}
            />
          </div>
        </Row>
        <Row label="Без маркера, почти прямая — для гостя: «ваш путь» с приглашением указать дату">
          <div className="w-full rounded-lg bg-surface p-4">
            <Path
              shape="line"
              progress={0}
              label="Ваш путь: укажите дату, и мы покажем вашу неделю."
              milestones={[
                { at: 0, label: 'Сегодня' },
                { at: 1, label: 'ПДР' },
              ]}
            />
            <Button className="mt-2">Указать дату</Button>
          </div>
        </Row>
      </Section>

      <Section
        id="kit-viz"
        title="Визуализации"
        description="Только описательные: без оценок «норма/плохо» и без красного. Подписи — текстом."
      >
        <div className="flex flex-wrap items-center gap-6">
          <Ring value={3} total={5} label="Сделано 3 дела из 5" />
          <div className="flex flex-col">
            <p className="font-display text-title-sm font-semibold text-ink">3 из 5</p>
            <p className="text-body-sm text-ink-muted">дел на сегодня отмечено</p>
          </div>
        </div>
        <figure className="flex flex-col gap-3">
          <figcaption className="text-body-sm font-semibold text-ink">Мои 14 дней</figcaption>
          <ol className="grid h-16 grid-cols-14 gap-1" aria-label="Отмеченные дела за 14 дней">
            {fourteen.map((n, i) => (
              <li key={i} className="flex items-end overflow-hidden rounded-xs bg-viz-track">
                <span className="sr-only">{`День ${i + 1}: ${n} из 3`}</span>
                <span
                  className="block w-full origin-bottom rounded-xs bg-viz-5 motion-safe:animate-bar-grow"
                  style={{ height: `${(n / 3) * 100}%`, animationDelay: `${i * 30}ms` }}
                />
              </li>
            ))}
          </ol>
          <p className="text-caption text-ink-muted">
            Высота — сколько дел из трёх отмечено в этот день.
          </p>
        </figure>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5" aria-label="Палитра визуализаций">
          {[
            ['bg-viz-1', 'Лаванда', 'беременность'],
            ['bg-viz-2', 'Персик', 'тропинка'],
            ['bg-viz-3', 'Голубой', 'после родов'],
            ['bg-viz-4', 'Песок', 'санитарные дни'],
            ['bg-viz-5', 'Шалфей', 'сделано'],
          ].map(([bg, name, role]) => (
            <li key={bg} className="flex flex-col gap-1">
              <span aria-hidden="true" className={`block h-8 rounded-sm ${bg}`} />
              <span className="text-caption text-ink">{name}</span>
              <span className="text-caption text-ink-muted">{role}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="kit-palette"
        title="Палитра"
        description="Бежевый — основа, лаванда — действие. Глубина — разницей фонов, почти без теней."
      >
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Swatch className="bg-oat" name="Овёс" hex="#EFE4D8" note="фон экрана" />
          <Swatch className="bg-milk" name="Молоко" hex="#FBF7F2" note="группы, листы, поля" />
          <Swatch className="bg-plum" name="Тёмно-синий" hex="#1F2E5A" note="тёмный акцентный блок" />
          <Swatch className="bg-accent" name="Синий" hex="#2853C0" note="действие; белый 6.80" />
          <Swatch className="bg-peach" name="Персик" hex="#F2C3A4" note="тропинка на сливе 7.90" />
          <Swatch className="bg-sage" name="Шалфей" hex="#7FA08A" note="сделано (декор)" />
          <Swatch className="bg-ink" name="Текст" hex="#2E2330" note="14.07 на молоке" />
          <Swatch className="bg-ink-muted" name="Вторичный" hex="#645461" note="6.60 на молоке" />
          <Swatch
            className="bg-urgent"
            name="Срочно"
            hex="#AE3F33"
            note="только «Срочно» и флаги"
          />
        </ul>
      </Section>

      <Section
        id="kit-type"
        title="Типографика"
        description="Unbounded — только крупно, от 20px. Onest — всё остальное."
      >
        <div className="flex flex-col gap-3">
          <p className="font-display text-display-lg font-semibold">25 неделя</p>
          <p className="font-display text-display font-semibold">Ваш путь</p>
          <p className="font-display text-title font-semibold">Заголовок экрана, 24</p>
          <p className="font-display text-title-sm font-medium">Заголовок секции, 20</p>
          <p className="text-body">
            Основной текст 17px. Короткие фразы, глаголы действия, на «вы».
          </p>
          <p className="text-body-sm">Строки списков и кнопки, 16px.</p>
          <p className="text-caption text-ink-muted">Подписи и даты, 14px.</p>
        </div>
      </Section>

      <Section id="kit-logo" title="Логотип и шапка">
        <div className="overflow-hidden rounded-xl bg-hero px-gutter pt-4 lg:bg-transparent lg:px-0 lg:pt-0">
          <HeroHeader>
            <Logo tagline="always" href={null} />
            <p className="mt-6 font-display text-title font-semibold">Доброе утро, Анна</p>
            <p className="text-body-sm text-on-hero-muted lg:text-ink-muted">Сегодня 26 декабря</p>
          </HeroHeader>
          <Curtain className="pb-6">
            <SectionTitle action={{ href: '/kit', label: 'Все' }}>На этой неделе</SectionTitle>
            <p className="text-body-sm text-ink-muted">
              Шторка заходит на шапку мягким выгнутым краем — органическая форма вместо ровного
              скругления.
            </p>
          </Curtain>
        </div>
        <Row label="Логотип на светлом (вход, ошибки) и на лаванде">
          <div className="w-full rounded-md bg-surface p-4">
            <Logo variant="color" tagline="always" href={null} />
          </div>
          <div className="w-full rounded-md bg-accent p-4">
            <Logo variant="white" tagline="always" href={null} />
          </div>
        </Row>
      </Section>

      <Section
        id="kit-urgent"
        title="Срочно"
        description="Всегда видна в шапке. Крупный вариант 56px — на «Сегодня» и в «Красных флагах»."
      >
        <UrgentButton size="block" />
      </Section>

      <Section id="kit-buttons" title="Кнопки">
        <Row label="primary (одна на экран), tonal, secondary, ghost; 44px">
          <Button>Записаться</Button>
          <Button variant="tonal">Позже</Button>
          <Button variant="secondary">Подробнее</Button>
          <Button variant="ghost">Отмена</Button>
        </Row>
        <Row label="lg 56px на всю ширину">
          <Button size="lg" fullWidth>
            Подобрать роддом
          </Button>
        </Row>
        <Row label="Загрузка и недоступная">
          <Button
            loading={loading}
            loadingLabel="Отправляем…"
            onClick={() => {
              setLoading(true)
              window.setTimeout(() => setLoading(false), 1500)
            }}
          >
            Отправить заявку
          </Button>
          <Button disabled>Недоступно</Button>
          <IconButton
            label="Поделиться"
            icon={<Share className="size-6" strokeWidth={1.75} />}
            variant="secondary"
          />
        </Row>
      </Section>

      <Section
        id="kit-forms"
        title="Формы и выбор"
        description="Отметьте дело: галочка прорисуется, вокруг мягко разойдётся шалфей."
      >
        <div className="flex flex-col rounded-lg bg-surface px-4 py-2">
          <Checkbox
            label="Собрать документы в роддом"
            description="Паспорт, полис, обменная карта"
          />
          <Checkbox label="Записаться на экскурсию" defaultChecked />
          <Checkbox label="Недоступный пункт" disabled />
        </div>
        <div className="flex items-center justify-between rounded-lg bg-surface px-4 py-1">
          <span className="text-body-sm text-ink">Напоминания</span>
          <Switch label="Напоминания" defaultChecked />
        </div>
        <SegmentedControl
          label="Раздел"
          options={[
            { value: 'feed', label: 'Записи' },
            { value: 'doctor', label: 'Вопросы врачу' },
            { value: 'plan', label: 'План' },
          ]}
        />
        <ChipGroup label="Фильтр объявлений">
          {filters.map((f) => (
            <Chip
              key={f}
              selected={selected.includes(f)}
              icon={f === 'Рядом со мной' ? <MapPin /> : undefined}
              onClick={() =>
                setSelected((s) => (s.includes(f) ? s.filter((x) => x !== f) : [...s, f]))
              }
            >
              {f}
            </Chip>
          ))}
        </ChipGroup>
        <Input label="Дата ПДР" type="date" hint="Посмотрите в обменной карте" />
        <Input label="Телефон" error="Укажите номер полностью, 11 цифр" defaultValue="+7 351" />
        <Textarea label="Вопрос врачу" optional />
        <RadioGroup
          legend="Нужны партнёрские роды?"
          defaultValue="yes"
          options={[
            { value: 'yes', label: 'Да', description: 'Покажем роддома, где это бесплатно' },
            { value: 'no', label: 'Нет' },
            { value: 'unknown', label: 'Пока не знаю' },
          ]}
        />
        <Stepper steps={podborSteps} current={step} />
        <div className="flex gap-3">
          <Button
            variant="secondary"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            Назад
          </Button>
          <Button
            disabled={step === podborSteps.length - 1}
            onClick={() => setStep((s) => Math.min(podborSteps.length - 1, s + 1))}
          >
            Дальше
          </Button>
        </div>
      </Section>

      <Section
        id="kit-lists"
        title="Списки"
        description="Строки на «молоке» с тонкими разделителями. Иконки свободные, без подложек."
      >
        <ListGroup
          title="Мой роддом"
          action={{ href: '/roddoma', label: 'Каталог' }}
          footer="Телефон доступен и без интернета."
        >
          <ListRow
            icon={<Building2 strokeWidth={1.75} />}
            label="Областной перинатальный центр"
            description="Ленинский район"
            href="/roddoma"
          />
          <ListRow
            icon={<Droplets strokeWidth={1.75} />}
            label="Санитарные дни"
            value="3–17 марта"
            trailing={<Badge tone="wash">Скоро</Badge>}
          />
          <ListRow
            icon={<TriangleAlert strokeWidth={1.75} />}
            iconTone="urgent"
            label="Красные флаги"
            href="/flagi"
          />
        </ListGroup>
        <ListGroup title="События">
          <ListRow
            wideLeading
            icon={<DateLeaf day="2027-01-14" />}
            label="Школа для будущих родителей"
            description="14 января, 11:00, онлайн"
            href="/sobytiya"
          />
          <ListRow
            wideLeading
            icon={<DateLeaf day="2027-01-20" />}
            label="Экскурсия в роддом №2"
            description="20 января, 15:00"
            href="/sobytiya"
          />
        </ListGroup>
      </Section>

      <Section
        id="kit-cards"
        title="Карточки и плитки"
        description="Карточкой выделяется только отдельный объект. Hover — смена фона, без подпрыгиваний."
      >
        <CardLink href="/roddoma" padding="lg">
          <p className="font-display text-title-sm font-medium">Роддом №2</p>
          <p className="mt-1 text-body-sm text-ink-muted">Партнёрские роды бесплатно</p>
          <p className="text-body-sm text-ink-muted">Ближайшие санитарные дни в марте</p>
        </CardLink>
        <div className="grid grid-cols-2 gap-3">
          <Card tone="accent">Мягкая лаванда</Card>
          <Card tone="secondary">После родов</Card>
        </div>
        <StatTiles label="Мои разделы">
          <StatTile
            icon={NotebookPen}
            title="Дневник"
            value={<CountUp value={12} />}
            label="записей"
            href="/dnevnik"
          />
          <StatTile
            icon={MessageCircleQuestionMark}
            title="Вопросы врачу"
            value={3}
            label="вопроса"
            href="/dnevnik"
          />
          <StatTile icon={ListChecks} value={4} label="дела" />
          <StatTile icon={Luggage} iconTone="secondary" value={18} label="вещей в сумке" />
        </StatTiles>
        <ShortcutTiles>
          <ShortcutTile
            href="/roddoma"
            icon={Building2}
            title="Роддома"
            caption="14 в Челябинске"
          />
          <ShortcutTile
            href="/sobytiya"
            icon={Ticket}
            title="События"
            caption="ближайшее 14 января"
          />
          <ShortcutTile
            href="/specialisty"
            icon={HeartHandshake}
            title="Специалисты"
            caption="доулы, ГВ, психологи"
          />
          <ShortcutTile
            href="/obyavleniya"
            icon={UsersRound}
            title="Объявления"
            caption="отдам и обменяю"
          />
        </ShortcutTiles>
        <BentoGrid className="lg:grid-cols-2 xl:grid-cols-2">
          <BentoPanel size="wide" tone="dark" labelledBy="kit-bento-week">
            <h3 id="kit-bento-week" className="font-display text-title-sm font-medium">
              Неделя 25
            </h3>
            <p className="text-body-sm text-on-inverse-muted">Сливовый блок — один на экран.</p>
          </BentoPanel>
          <BentoCard
            href="/sobytiya"
            title="События недели"
            subtitle="3 встречи рядом"
            icon={<CalendarDays />}
          />
          <BentoCard
            href="/roddoma"
            tone="peach"
            title="Подобрать роддом"
            subtitle="5 вопросов"
            icon={<Building2 />}
            action="Начать"
            actionVariant="primary"
          />
        </BentoGrid>
        <div className="flex items-center gap-4">
          <Avatar initial="А" size="md" />
          <Avatar initial="М" size="sm" />
        </div>
      </Section>

      <Section id="kit-status" title="Статусы и плашки">
        <Row label="Бейджи: цвет не единственный носитель смысла — есть текст или иконка">
          <Badge>Платно</Badge>
          <Badge tone="accent">Запись</Badge>
          <Badge tone="secondary">После родов</Badge>
          <Badge tone="success">Подтверждена</Badge>
          <Badge tone="wash" icon={<Droplets />}>
            Санитарные дни 3–17 марта
          </Badge>
          <Tag>Ленинский район</Tag>
        </Row>
        <Notice tone="info" title="Запись не подтверждена">
          Роддом ответит в течение двух рабочих дней.
        </Notice>
        <Notice tone="warning" title="С 3 по 17 марта плановые санитарные дни">
          В эти дни роддом не принимает, вас направят в другой, это нормально.
        </Notice>
        <Notice tone="success" title="Заявка отправлена">
          Мы пришлём письмо, когда роддом подтвердит.
        </Notice>
        <Notice tone="info" icon={<WifiOff strokeWidth={1.75} />} title="Нет интернета">
          «Срочно» и «Красные флаги» работают без сети.
        </Notice>
      </Section>

      <Section
        id="kit-progress"
        title="Неделя и яичко"
        description="Компактные индикаторы срока. В тихом режиме скрыты."
      >
        <ProgressWeek week={24} day={3} />
        <ProgressWeek week={12} stage="postpartum" size="compact" />
        <div className="rounded-lg bg-surface p-4">
          <EggProgress week={30} day={2} size="compact" />
        </div>
      </Section>

      <Section
        id="kit-egg"
        title="Этапы яичка"
        description="Стадии по сроку (src/lib/eggProgress.ts). Целое яйцо растёт с 70% до 100% к 36 неделе; после родов птенчик растёт ступенями."
      >
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {(
            [
              { stage: 'whole', scale: 0.7, title: 'Целое, маленькое', when: '1 неделя' },
              { stage: 'whole', scale: 0.85, title: 'Целое, растёт', when: '≈ 18 неделя' },
              { stage: 'whole', scale: 1, title: 'Целое, во весь рост', when: 'до 35+6' },
              { stage: 'hairline', scale: 1, title: 'Первая трещинка', when: '36+0 … 37+6' },
              { stage: 'cracked', scale: 1, title: 'Сетка трещин', when: '38+0 … 39+6' },
              { stage: 'hatching', scale: 1, title: 'Вылупляется', when: '40+0 и после ПДР' },
              {
                stage: 'chick',
                growth: 0,
                scale: 1,
                title: 'Птенчик',
                when: 'после родов, 1–13 нед',
              },
              {
                stage: 'chick',
                growth: 1,
                scale: 1,
                title: 'Птенчик подрос',
                when: 'после родов, 14–27 нед',
              },
              {
                stage: 'chick',
                growth: 2,
                scale: 1,
                title: 'Птенчик большой',
                when: 'после родов, 28–40 нед',
              },
            ] as const
          ).map((e, i) => (
            <li
              key={i}
              className="flex flex-col items-center gap-2 rounded-lg bg-surface p-4 text-center"
            >
              <span className="grid h-24 place-items-end">
                <span style={{ scale: e.scale }} className="block origin-bottom">
                  <EggFigure
                    stage={e.stage}
                    growth={'growth' in e ? e.growth : 0}
                    className="h-20 w-auto"
                  />
                </span>
              </span>
              <span className="text-body-sm font-semibold text-ink">{e.title}</span>
              <span className="text-caption text-ink-muted">{e.when}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="kit-flags" title="Красные флаги">
        <RedFlagCard flag={mockRedFlags[0]} />
        <RedFlagCard flag={mockPostpartumRedFlags[3]} />
      </Section>

      <Section id="kit-states" title="Пусто, загрузка, ошибка">
        <Card padding="md">
          <EmptyState
            title="Здесь будут ваши записи"
            description="Можно писать по слову в день: никто, кроме вас, их не увидит."
            action={<Button variant="tonal">Записать первую мысль</Button>}
          />
        </Card>
        <Card padding="md">
          <EmptyState
            icon={<CircleAlert />}
            title="Не получилось загрузить"
            description="Проверьте интернет и попробуйте ещё раз."
            action={<Button variant="secondary">Повторить</Button>}
          />
        </Card>
        <SkeletonList count={1} withMedia label="Загружаем роддома" />
        <div className="flex flex-col gap-2" aria-hidden="true">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </Section>

      <Section
        id="kit-sheet"
        title="Нижний лист"
        description="Выезжает снизу. Esc закрывает, фокус остаётся внутри, кроме «Срочно» в шапке."
      >
        <Button variant="secondary" onClick={() => setSheetOpen(true)}>
          Открыть лист
        </Button>
        <Sheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="Добавьте на экран «Домой»"
          description="Так приложение откроется в одно касание и сможет присылать напоминания."
          footer={
            <Button fullWidth size="lg" onClick={() => setSheetOpen(false)}>
              Понятно
            </Button>
          }
        >
          <ol className="flex flex-col gap-3 text-body">
            <li className="flex items-center gap-3">
              <Share
                aria-hidden="true"
                className="size-6 shrink-0 text-accent"
                strokeWidth={1.75}
              />
              Нажмите «Поделиться» внизу Safari
            </li>
            <li className="flex items-center gap-3">
              <SquarePlus
                aria-hidden="true"
                className="size-6 shrink-0 text-accent"
                strokeWidth={1.75}
              />
              Выберите «На экран „Домой“»
            </li>
          </ol>
        </Sheet>
      </Section>
    </div>
  )
}
