import * as migration_20261216_092541_initial from './20261216_092541_initial';
import * as migration_20261216_093129_optional_company from './20261216_093129_optional_company';
import * as migration_20261216_093536_role_optional from './20261216_093536_role_optional';
import * as migration_20261216_110733_push_subscriptions from './20261216_110733_push_subscriptions';

export const migrations = [
  {
    up: migration_20261216_092541_initial.up,
    down: migration_20261216_092541_initial.down,
    name: '20261216_092541_initial',
  },
  {
    up: migration_20261216_093129_optional_company.up,
    down: migration_20261216_093129_optional_company.down,
    name: '20261216_093129_optional_company',
  },
  {
    up: migration_20261216_093536_role_optional.up,
    down: migration_20261216_093536_role_optional.down,
    name: '20261216_093536_role_optional',
  },
  {
    up: migration_20261216_110733_push_subscriptions.up,
    down: migration_20261216_110733_push_subscriptions.down,
    name: '20261216_110733_push_subscriptions'
  },
];
