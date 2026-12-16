import * as migration_20261216_092541_initial from './20261216_092541_initial';

export const migrations = [
  {
    up: migration_20261216_092541_initial.up,
    down: migration_20261216_092541_initial.down,
    name: '20261216_092541_initial'
  },
];
