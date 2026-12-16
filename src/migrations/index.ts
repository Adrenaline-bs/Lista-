import * as migration_20261216_092541_initial from './20261216_092541_initial';
import * as migration_20261216_093129_optional_company from './20261216_093129_optional_company';

export const migrations = [
  {
    up: migration_20261216_092541_initial.up,
    down: migration_20261216_092541_initial.down,
    name: '20261216_092541_initial',
  },
  {
    up: migration_20261216_093129_optional_company.up,
    down: migration_20261216_093129_optional_company.down,
    name: '20261216_093129_optional_company'
  },
];
