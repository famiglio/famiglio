/**
 * @file czg commit prompt configuration for this project.
 * Documentation: https://cz-git.qbb.sh/config/
 */
import { definePrompt } from 'czg';
import { config } from '@famiglio/cz-config';

export default definePrompt({
  ...config,
  useEmoji: true,
});
