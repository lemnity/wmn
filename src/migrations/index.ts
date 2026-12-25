import * as migration_20261225_210049_initial from './20261225_210049_initial';
import * as migration_20261225_211105_daily_tips_unique_day from './20261225_211105_daily_tips_unique_day';

export const migrations = [
  {
    up: migration_20261225_210049_initial.up,
    down: migration_20261225_210049_initial.down,
    name: '20261225_210049_initial',
  },
  {
    up: migration_20261225_211105_daily_tips_unique_day.up,
    down: migration_20261225_211105_daily_tips_unique_day.down,
    name: '20261225_211105_daily_tips_unique_day'
  },
];
