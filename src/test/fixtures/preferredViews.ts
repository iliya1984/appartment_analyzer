import config from '../../../fixtures/preferred-views.json';
import { parsePreferredViews } from '@/domain/preferredViews';

/**
 * Frozen copy of config/preferred-views.json (the four rank views), so editing the live config
 * never breaks tests.
 */
export const preferredViewsConfig: unknown = config;

/** The views of the frozen copy. */
export const fixturePreferredViews = () => parsePreferredViews(config).views;
