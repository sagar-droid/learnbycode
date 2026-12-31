import { seedTemplateDatabase } from './seed';
import { config } from '../../config';

seedTemplateDatabase()
  .then(() => {
    console.log(`Seeded template database "${config.mysql.templateDb}" successfully.`);
    process.exit(0);
  })
  .catch((err) => {
    console.error('Failed to seed MySQL template database:', err);
    process.exit(1);
  });
