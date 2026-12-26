'use client'

import {
  BellRing,
  Bookmark,
  Building2,
  CalendarCheck,
  CalendarDays,
  CalendarHeart,
  CircleAlert,
  Droplets,
  Gift,
  HeartHandshake,
  ListChecks,
  Luggage,
  MapPin,
  MessageCircleQuestionMark,
  MessagesSquare,
  Moon,
  NotebookPen,
  Repeat2,
  Search,
  Share,
  SquarePlus,
  Ticket,
  TriangleAlert,
  UsersRound,
  WifiOff,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { EggProgress } from '../egg/EggProgress'
import { mockPostpartumRedFlags, mockRedFlags } from '../mock'
import { RedFlagCard } from '../safety/RedFlagCard'
import { bottomNav } from '../shell/nav'
import { Logo } from '../shell/Logo'
import { UrgentButton } from '../shell/UrgentButton'
import { MATERNITY_PHONE_KEY } from '../shell/phone'
import { SPEC_ICONS } from '../specialists/specIcons'
import { DateLeaf } from '../ui/DateLeaf'
import { IconBadge } from '../ui/IconBadge'
import { ShortcutTile, ShortcutTiles } from '../ui/ShortcutTile'
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  Checkbox,
  Chip,
  ChipGroup,
  EmptyState,
  IconButton,
  Input,
  List,
  ListItem,
  Notice,
  ProgressWeek,
  RadioGroup,
  SegmentedControl,
  Sheet,
  Skeleton,
  SkeletonList,
  Stepper,
  Tag,
  Textarea,
  ListGroup,
  ListRow,
  Switch,
  StatTile,
  StatTiles,
  HeroHeader,
  Curtain,
  Avatar,
} from '../ui'

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 border-t border-line pt-6">
      <h2 id={id} className="text-title font-semibold">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-caption font-medium text-ink-muted">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  )
}

const eggCases = [
  { key: 'p8', props: { week: 8, day: 2 } },
  { key: 'p20', props: { week: 20, day: 4 } },
  { key: 'p30', props: { week: 30, day: 1 } },
  { key: 'p36', props: { week: 36, day: 2 } },
  { key: 'p38', props: { week: 38, day: 5 } },
  { key: 'p40', props: { week: 40, day: 3, isPastDue: true } },
  { key: 'pp2', props: { phase: 'postpartum' as const, week: 2, day: 3 } },
  { key: 'pp30', props: { phase: 'postpartum' as const, week: 30, day: 6 } },
]

const podborSteps = ['Район', 'Партнёрские роды', 'Совместное пребывание', 'Направление', 'Результат']
const filters = ['Отдам', 'Нужно', 'Обмен', 'Продам', 'Рядом со мной']

export function KitShowcase() {
  const [quiet, setQuiet] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [step, setStep] = useState(1)
  const [selected, setSelected] = useState<string[]>(['Отдам'])
  const [loading, setLoading] = useState(false)
  const [savedPhone, setSavedPhone] = useState<boolean | null>(null)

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
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-display font-bold">UI-кит</h1>
        <p className="text-body text-ink-muted">
          Все компоненты и состояния. Красный здесь встречается только в «Срочно» и «Красных флагах».
        </p>
        <Card tone="sunken" className="flex flex-col gap-3">
          <Checkbox
            label="Тихий режим (.quiet на <html>)"
            description="Палитра графитовая, сериф заменён на Onest, неделя и иллюстрации скрыты. «Срочно» не меняется."
            checked={quiet}
            onChange={toggleQuiet}
          />
          <Button variant="secondary" onClick={togglePhone}>
            {savedPhone ? 'Убрать телефон роддома из «Срочно»' : 'Сохранить телефон роддома для «Срочно»'}
          </Button>
        </Card>
      </header>

      <Section id="kit-logo" title="Логотип">
        <Row label="color — светлые экраны (вход, ошибки)">
          <div className="w-full rounded-md bg-surface p-4">
            <Logo variant="color" tagline="always" href={null} />
          </div>
        </Row>
        <Row label="header — бежевая шапка (по умолчанию; в тёмной теме и тихом режиме перекрашивается токенами)">
          <div className="w-full rounded-md bg-hero p-4">
            <Logo tagline="always" href={null} />
          </div>
        </Row>
        <Row label="white — на фиолетовых плашках и фото">
          <div className="w-full rounded-md bg-accent p-4">
            <Logo variant="white" tagline="always" href={null} />
          </div>
        </Row>
      </Section>

      <Section id="kit-urgent" title="Срочно">
        <Row label="В шапке — компактная пилюля 44px (см. вверху экрана). Крупный вариант 56px:">
          <UrgentButton size="block" />
        </Row>
        <p className="text-caption text-ink-muted">Лист «Срочно» ложится поверх всего, обычные листы шапку не перекрывают.</p>
      </Section>

      <Section id="kit-buttons" title="Кнопки">
        <Row label="primary (одна на экран) / tonal / secondary / ghost, md 44px">
          <Button>Записаться</Button>
          <Button variant="tonal">Позже</Button>
          <Button variant="secondary">Подробнее</Button>
          <Button variant="ghost">Отмена</Button>
        </Row>
        <Row label="lg 56px, на всю ширину">
          <Button size="lg" fullWidth>
            Подобрать роддом
          </Button>
        </Row>
        <Row label="loading / disabled">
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
          <Button loading variant="secondary">
            Загрузка
          </Button>
          <Button disabled>Недоступно</Button>
        </Row>
        <Row label="inverse — главная кнопка на бежевой шапке (фиолетовая pill с тенью)">
          <div className="w-full rounded-md bg-hero p-4">
            <Button variant="inverse" size="lg" fullWidth icon={<CalendarDays aria-hidden="true" className="size-5" />}>
              Моя неделя
            </Button>
          </div>
        </Row>
        <Row label="ссылка-кнопка, с иконкой">
          <ButtonLink href="/roddoma" variant="secondary" icon={<MapPin aria-hidden="true" className="size-5" />}>
            Маршрут
          </ButtonLink>
        </Row>
        <Row label="IconButton 44×44">
          <IconButton label="Поиск" icon={<Search className="size-6" strokeWidth={1.75} />} />
          <IconButton label="В избранное" variant="secondary" icon={<Bookmark className="size-6 text-accent" strokeWidth={1.75} />} />
          <IconButton label="Поделиться" disabled icon={<Share className="size-6" strokeWidth={1.75} />} />
        </Row>
      </Section>

      <Section id="kit-hero" title="Шапка, плитки, шторка">
        <div className="overflow-hidden rounded-md">
          <HeroHeader className="mx-0 mt-0">
            <div className="flex items-center gap-3">
              <Avatar initial="А" size="sm" />
              <p className="text-title-sm font-bold">Добрый день, Анна</p>
            </div>
            <StatTiles label="Пример плиток">
              <StatTile icon={NotebookPen} value={12} label="дневник" title="Дневник" unit="записей" href="#kit-stat" />
              <StatTile icon={ListChecks} value="0/3" label="дела" title="Дела на сегодня" unit="сделано" href="#kit-stat" />
              <StatTile icon={CalendarCheck} value={1} label="записи" title="Мои записи" unit="запись" href="#kit-stat" />
              <StatTile icon={MessageCircleQuestionMark} value={3} label="вопросы" title="Вопросы врачу" unit="вопроса" href="#kit-stat" />
            </StatTiles>
          </HeroHeader>
          <Curtain className="mx-0 pb-4">
            <p className="px-4 text-caption text-ink-muted">
              Шторка заходит скруглённым верхом на шапку. Иконка внутри плитки, на экранах уже 375px — 2×2.
            </p>
          </Curtain>
        </div>
      </Section>

      <Section id="kit-icons" title="Иконки вместо эмодзи (IconBadge)">
        <Row label="md — 40px, иконка 20px; тоны accent · urgent (только «Красные флаги») · wash · secondary">
          <IconBadge icon={Building2} />
          <IconBadge icon={TriangleAlert} tone="urgent" />
          <IconBadge icon={Droplets} tone="wash" />
          <IconBadge icon={MessagesSquare} tone="secondary" />
        </Row>
        <Row label="sm — 32px (в StatTile)">
          <IconBadge icon={NotebookPen} size="sm" />
          <IconBadge icon={ListChecks} size="sm" />
          <IconBadge icon={CalendarCheck} size="sm" />
          <IconBadge icon={MapPin} size="sm" />
        </Row>
        <Row label="Направления специалистов">
          {Object.entries(SPEC_ICONS).map(([key, Icon]) => (
            <IconBadge key={key} icon={Icon} />
          ))}
        </Row>
      </Section>

      <Section id="kit-shortcuts" title="Плитки-разделы (ShortcutTile)">
        <ShortcutTiles label="Пример разделов">
          <ShortcutTile href="/kit" icon={Building2} title="Роддома" caption="3 в каталоге" />
          <ShortcutTile href="/kit" icon={CalendarHeart} title="События" caption="ближайшее 14 января" />
          <ShortcutTile href="/kit" icon={Luggage} title="Сумка в роддом" caption="список из 30 вещей" />
          <ShortcutTile href="/kit" icon={UsersRound} title="Специалисты" caption="доулы, ГВ, психологи" />
        </ShortcutTiles>
      </Section>

      <Section id="kit-group-action" title="Группа со ссылкой в заголовке, «листок» даты, метка мойки">
        <ListGroup title="Роддома" action={{ href: '/kit', label: 'Все 3' }} footer="Данные обновляют сотрудники роддомов, дата — в карточке">
          <ListRow href="/kit" icon={<Building2 strokeWidth={1.75} />} label="Перинатальный центр (пример)" description="Советский · Принимает" />
          <ListRow
            href="/kit"
            icon={<Building2 strokeWidth={1.75} />}
            label="Роддом № 1 (пример)"
            description={
              <Badge tone="wash" icon={<Droplets strokeWidth={2} />}>
                Мойка до 5 января
              </Badge>
            }
          />
        </ListGroup>
        <ListGroup title="Ближайшие события" action={{ href: '/kit', label: 'События' }}>
          <ListRow href="/kit" icon={<DateLeaf day="2027-01-14" />} wideLeading label="Экскурсия по перинатальному центру" description="11:00 · бесплатно" />
          <ListRow href="/kit" icon={<DateLeaf day="2027-01-20" />} wideLeading label="Лекция о сне" description="18:30 · 1 500 ₽" />
        </ListGroup>
        <Row label="Карточка-приглашение (вес «а»)">
          <section className="flex w-full flex-col gap-3 rounded-xl border border-line bg-surface p-5 shadow-xs">
            <div className="flex items-center gap-3">
              <IconBadge icon={CalendarDays} />
              <p className="text-title-sm font-bold text-ink">Ваша неделя</p>
            </div>
            <p className="text-body text-ink-muted">Укажите дату — покажем дела на сегодня.</p>
            <Button variant="secondary" fullWidth>
              Войти по email или VK ID
            </Button>
          </section>
        </Row>
        <Row label="Карточка-звонок (тихий режим)">
          <a href="/kit" className="flex min-h-[4.5rem] w-full items-center gap-4 rounded-lg bg-surface px-4 py-3 shadow-card hover:bg-surface-sunken">
            <IconBadge icon={HeartHandshake} />
            <span className="flex flex-col">
              <span className="text-body font-semibold text-ink">Телефон доверия</span>
              <span className="text-caption text-ink-muted">Бесплатно, круглосуточно</span>
            </span>
          </a>
        </Row>
      </Section>

      <Section id="kit-groups" title="Группы списков (iOS)">
        <ListGroup title="Настройки" footer="Сноска под группой.">
          <ListRow icon={<BellRing strokeWidth={1.75} />} label="Уведомления" trailing={<Switch label="Уведомления" defaultChecked />} />
          <ListRow href="/kit" icon={<Moon strokeWidth={1.75} />} label="Тихий режим" value="Выкл" />
          <ListRow href="/kit" icon={<Building2 strokeWidth={1.75} />} label="Выбранный роддом" value="Перинатальный центр" />
          <ListRow icon={<Bookmark strokeWidth={1.75} />} label="Без действия" description="Строка с описанием" />
        </ListGroup>
        <ListGroup aria-label="Без иконок">
          <ListRow href="/kit" label="Строка без иконки" />
          <ListRow label="Отключённый переключатель" trailing={<Switch label="Недоступно" disabled />} />
        </ListGroup>
      </Section>

      <Section id="kit-badges" title="Бейджи и теги">
        <Row label="Badge (статус — всегда с иконкой или словом)">
          <Badge tone="wash" icon={<Droplets />}>Мойка 3–17 марта</Badge>
          <Badge tone="success">Подтверждена</Badge>
          <Badge tone="accent">Новая</Badge>
          <Badge tone="secondary" icon={<Ticket />}>Экскурсия</Badge>
          <Badge>Платно</Badge>
        </Row>
        <Row label="Tag">
          <Tag>Отдам</Tag>
          <Tag>Ленинский район</Tag>
        </Row>
      </Section>

      <Section id="kit-chips" title="Чипы-фильтры">
        <ChipGroup label="Тип объявления">
          {filters.map((f) => (
            <Chip
              key={f}
              selected={selected.includes(f)}
              icon={f === 'Отдам' ? <Gift /> : f === 'Обмен' ? <Repeat2 /> : undefined}
              onClick={() => setSelected((s) => (s.includes(f) ? s.filter((x) => x !== f) : [...s, f]))}
            >
              {f}
            </Chip>
          ))}
          <Chip disabled>Недоступно</Chip>
        </ChipGroup>
      </Section>

      <Section id="kit-forms" title="Поля ввода">
        <Input label="Email" type="email" placeholder="name@example.ru" autoComplete="email" hint="Пришлём код для входа" />
        <Input label="Код из письма" inputMode="numeric" defaultValue="12345" error="Код из 6 цифр. Проверьте письмо ещё раз." />
        <Input label="Телефон" optional type="tel" placeholder="+7" />
        <Input label="Город" disabled defaultValue="Челябинск" />
        <Textarea label="Запись в дневник" placeholder="Как вы сегодня?" hint="Видите только вы" />
        <Textarea label="Описание объявления" error="Добавьте пару слов о состоянии вещи." />
        <div>
          <Checkbox label="Спросить врача" description="Запись попадёт в список вопросов к приёму" defaultChecked />
          <Checkbox label="Согласен(на) на обработку данных о здоровье" />
          <Checkbox label="Недоступно" disabled />
        </div>
      </Section>

      <Section id="kit-choice" title="Выбор">
        <SegmentedControl
          label="Раздел дневника"
          options={[
            { value: 'feed', label: 'Записи' },
            { value: 'doctor', label: 'Вопросы врачу' },
          ]}
        />
        <SegmentedControl
          label="Этап"
          options={[
            { value: 'pregnancy', label: 'Жду малыша' },
            { value: 'postpartum', label: 'Уже родила' },
          ]}
        />
        <RadioGroup
          legend="Нужны партнёрские роды?"
          defaultValue="yes"
          options={[
            { value: 'yes', label: 'Да', description: 'Покажем роддома, где это бесплатно' },
            { value: 'no', label: 'Нет' },
            { value: 'unknown', label: 'Пока не знаю' },
            { value: 'paid', label: 'Только платно', disabled: true },
          ]}
        />
      </Section>

      <Section id="kit-stepper" title="Stepper">
        <Stepper steps={podborSteps} current={step} />
        <div className="flex gap-3">
          <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            Назад
          </Button>
          <Button disabled={step === podborSteps.length - 1} onClick={() => setStep((s) => Math.min(podborSteps.length - 1, s + 1))}>
            Дальше
          </Button>
        </div>
      </Section>

      <Section id="kit-cards" title="Карточки и списки">
        <Card>
          <h3 className="text-title-sm font-semibold">Card surface</h3>
          <p className="text-body-sm text-ink-muted">Карточка на canvas с тёплой тенью.</p>
        </Card>
        <div className="grid grid-cols-3 gap-3">
          <Card tone="sunken">sunken</Card>
          <Card tone="accent">accent</Card>
          <Card tone="secondary">secondary</Card>
        </div>
        <List aria-label="Пример списка">
          <ListItem href="/sumka" leading={<CalendarDays />} title="Ссылка-строка" description="С шевроном" meta="14 января, 11:00" />
          <ListItem title="Статичная строка" description="Без действия" trailing={<Badge tone="success">Готово</Badge>} />
        </List>
      </Section>

      <Section id="kit-notice" title="Плашки">
        <Notice tone="info" title="Запись не подтверждена">Роддом ответит в течение двух рабочих дней.</Notice>
        <Notice tone="warning" title="С 3 по 17 марта плановая мойка">
          В эти дни роддом не принимает, вас направят в другой, это нормально.
        </Notice>
        <Notice tone="success" title="Заявка отправлена" live>
          Мы пришлём письмо, когда роддом подтвердит.
        </Notice>
        <Notice tone="info" icon={<WifiOff strokeWidth={1.75} />} title="Нет интернета">
          «Срочно» и «Красные флаги» работают без сети.
        </Notice>
      </Section>

      <Section id="kit-progress" title="Прогресс недели">
        <ProgressWeek week={24} day={3} />
        <ProgressWeek week={12} stage="postpartum" size="compact" />
        <div className="rounded-md bg-hero p-4">
          <ProgressWeek week={25} day={3} tone="onHero" />
        </div>
        <p className="text-caption text-ink-muted">В тихом режиме оба блока скрыты.</p>
      </Section>

      <Section id="kit-egg" title="Яичко — индикатор срока">
        <p className="text-body-sm text-ink-muted">
          Бегунок сдвигается каждый день. 36 недель — трещинка, 38 — сетка трещин, 40 и позже — крышечка
          приподнята, после родов — птенчик. В тихом режиме скрыт.
        </p>
        {(
          [
            ['default', 'На светлом', 'bg-surface shadow-card'],
            ['onHero', 'На бежевой шапке', 'bg-hero'],
            ['onInverse', 'На тёмной карточке (ПК)', 'bg-inverse'],
          ] as const
        ).map(([tone, label, bg]) => (
          <Row key={tone} label={label}>
            <div className="grid w-full gap-3 sm:grid-cols-2">
              {eggCases.map((c) => (
                <div key={c.key} className={`rounded-md p-4 ${bg}`}>
                  <EggProgress tone={tone} size="compact" {...c.props} />
                </div>
              ))}
            </div>
          </Row>
        ))}
      </Section>

      <Section id="kit-flags" title="Красные флаги">
        <RedFlagCard flag={mockRedFlags[0]} />
        <RedFlagCard flag={mockPostpartumRedFlags[3]} />
      </Section>

      <Section id="kit-states" title="Пусто, загрузка, ошибка">
        <Card padding="none">
          <EmptyState
            title="Здесь будут ваши записи"
            description="Можно писать по слову в день: никто, кроме вас, их не увидит."
            action={<Button variant="secondary">Написать</Button>}
          />
        </Card>
        <Card padding="none">
          <EmptyState
            icon={<CircleAlert />}
            title="Не получилось загрузить"
            description="Проверьте интернет и попробуйте ещё раз."
            action={<Button variant="secondary">Повторить</Button>}
          />
        </Card>
        <SkeletonList count={2} withMedia label="Загружаем роддома" />
        <div className="flex flex-col gap-2" aria-hidden="true">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </Section>

      <Section id="kit-sheet" title="Нижний лист">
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
              <Share aria-hidden="true" className="size-6 shrink-0 text-accent" strokeWidth={1.75} />
              1. Нажмите «Поделиться» внизу Safari
            </li>
            <li className="flex items-center gap-3">
              <SquarePlus aria-hidden="true" className="size-6 shrink-0 text-accent" strokeWidth={1.75} />
              2. Выберите «На экран „Домой“»
            </li>
            <li className="flex items-center gap-3">
              <Moon aria-hidden="true" className="size-6 shrink-0 text-accent" strokeWidth={1.75} />
              3. Откройте приложение с иконки
            </li>
          </ol>
          <Input label="Пример поля в листе" className="mt-4" />
        </Sheet>
        <p className="text-caption text-ink-muted">Esc закрывает, Tab не выходит из листа (кроме «Срочно» в шапке), фокус возвращается на кнопку.</p>
      </Section>

      <Section id="kit-nav" title="Нижняя навигация по вариантам">
        {(Object.keys(bottomNav) as Array<keyof typeof bottomNav>).map((variant) => (
          <Row key={variant} label={variant}>
            {[...bottomNav[variant].map((i) => i.label), 'Ещё'].map((label) => (
              <Tag key={label}>{label}</Tag>
            ))}
          </Row>
        ))}
      </Section>
    </div>
  )
}
