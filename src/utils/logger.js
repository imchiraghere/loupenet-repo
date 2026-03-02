import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

// Get the directory of the current module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

class Logger {
  constructor(isDev = true) {
    this.isDev = isDev;
    this.logsDir = logsDir;
    this.stream = null;
    this.currentDate = null;
  }

  // Get or create write stream for today's log file (non-blocking)
  getStream() {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

    // Create new stream if date changed or stream doesn't exist
    if (!this.stream || this.currentDate !== today) {
      if (this.stream) {
        this.stream.end();
      }
      const logFilePath = path.join(this.logsDir, `app-${today}.log`);
      this.stream = fs.createWriteStream(logFilePath, { flags: 'a' });
      this.currentDate = today;

      // Handle stream errors gracefully
      this.stream.on('error', (err) => {
        console.error('Log stream error:', err.message);
      });
    }
    return this.stream;
  }

  // Write message to log file (NON-BLOCKING - uses stream instead of appendFileSync)
  writeToFile(level, message, data = '') {
    try {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] [${level}] ${message} ${data}\n`;
      this.getStream().write(logMessage); // Non-blocking write
    } catch (err) {
      console.error('Failed to write to log file:', err.message);
    }
  }

  info(message, data = '') {
    console.log(`${colors.blue}[INFO]${colors.reset} ${message}`, data);
    this.writeToFile('INFO', message, data);
  }

  success(message, data = '') {
    console.log(`${colors.green}[SUCCESS]${colors.reset} ${message}`, data);
    this.writeToFile('SUCCESS', message, data);
  }

  warn(message, data = '') {
    console.warn(`${colors.yellow}[WARN]${colors.reset} ${message}`, data);
    this.writeToFile('WARN', message, data);
  }

  error(message, error = '') {
    console.error(`${colors.red}[ERROR]${colors.reset} ${message}`, error);
    this.writeToFile('ERROR', message, error);
  }

  debug(message, data = '') {
    if (this.isDev) {
      console.log(`${colors.cyan}[DEBUG]${colors.reset} ${message}`, data);
      this.writeToFile('DEBUG', message, data);
    }
  }
}

const logger = new Logger(process.env.NODE_ENV !== 'production');
export default logger;
