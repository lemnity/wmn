import * as migration_20261225_210049_initial from './20261225_210049_initial';
import * as migration_20261225_211105_daily_tips_unique_day from './20261225_211105_daily_tips_unique_day';
import * as migration_20261225_213153_excursion_requests_slot_consent from './20261225_213153_excursion_requests_slot_consent';
import * as migration_20261225_215728_lab_results from './20261225_215728_lab_results';
import * as migration_20261225_221324_specialists from './20261225_221324_specialists';
import * as migration_20261226_075821_notification_reminders from './20261226_075821_notification_reminders';
import * as migration_20261226_080228_events_calendar from './20261226_080228_events_calendar';
import * as migration_20261226_132514_specialist_booking from './20261226_132514_specialist_booking';

export const migrations = [
  {
    up: migration_20261225_210049_initial.up,
    down: migration_20261225_210049_initial.down,
    name: '20261225_210049_initial',
  },
  {
    up: migration_20261225_211105_daily_tips_unique_day.up,
    down: migration_20261225_211105_daily_tips_unique_day.down,
    name: '20261225_211105_daily_tips_unique_day',
  },
  {
    up: migration_20261225_213153_excursion_requests_slot_consent.up,
    down: migration_20261225_213153_excursion_requests_slot_consent.down,
    name: '20261225_213153_excursion_requests_slot_consent',
  },
  {
    up: migration_20261225_215728_lab_results.up,
    down: migration_20261225_215728_lab_results.down,
    name: '20261225_215728_lab_results',
  },
  {
    up: migration_20261225_221324_specialists.up,
    down: migration_20261225_221324_specialists.down,
    name: '20261225_221324_specialists',
  },
  {
    up: migration_20261226_075821_notification_reminders.up,
    down: migration_20261226_075821_notification_reminders.down,
    name: '20261226_075821_notification_reminders',
  },
  {
    up: migration_20261226_080228_events_calendar.up,
    down: migration_20261226_080228_events_calendar.down,
    name: '20261226_080228_events_calendar',
  },
  {
    up: migration_20261226_132514_specialist_booking.up,
    down: migration_20261226_132514_specialist_booking.down,
    name: '20261226_132514_specialist_booking'
  },
];
