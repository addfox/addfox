import { describe, it, expect, beforeEach, afterEach, rstest } from '@rstest/core';
import {
  startLoading,
  interruptLoading,
  log,
  setAddfoxLoggerRawWrites,
} from '../src/logger/index.js';

const ERASE_LINE = '\r\x1b[2K';

describe('loading indicator', () => {
  const captured: { stdout: string[]; stderr: string[] } = {
    stdout: [],
    stderr: [],
  };
  let isTTYDescriptor: PropertyDescriptor | undefined;

  beforeEach(() => {
    rstest.useFakeTimers();
    captured.stdout = [];
    captured.stderr = [];
    setAddfoxLoggerRawWrites({
      stdout: ((text: string) => {
        captured.stdout.push(text);
        return true;
      }) as NodeJS.WriteStream['write'],
      stderr: ((text: string) => {
        captured.stderr.push(text);
        return true;
      }) as NodeJS.WriteStream['write'],
    });
    isTTYDescriptor = Object.getOwnPropertyDescriptor(process.stdout, 'isTTY');
    Object.defineProperty(process.stdout, 'isTTY', { value: true, configurable: true });
    delete process.env.CI;
    delete process.env.ADDFOX_VERBOSE;
  });

  afterEach(() => {
    rstest.useRealTimers();
    setAddfoxLoggerRawWrites(null);
    if (isTTYDescriptor) {
      Object.defineProperty(process.stdout, 'isTTY', isTTYDescriptor);
    } else {
      delete (process.stdout as { isTTY?: boolean }).isTTY;
    }
  });

  it('does not draw frames before the show delay', () => {
    const handle = startLoading('Building extension...');
    expect(handle.active).toBe(true);
    rstest.advanceTimersByTime(299);
    expect(captured.stdout.join('')).not.toContain('Building extension...');
    handle.stop();
    expect(captured.stdout.join('')).not.toContain('Building extension...');
  });

  it('draws frames after the delay and erases the whole line per frame', () => {
    const handle = startLoading('Building extension...');
    rstest.advanceTimersByTime(300);
    rstest.advanceTimersByTime(160);
    const out = captured.stdout.join('');
    expect(out).toContain('Building extension...');
    expect(out).toContain(ERASE_LINE);
    handle.stop();
  });

  it('erases the frame in place on stop and restores the cursor', () => {
    const handle = startLoading('Building extension...');
    rstest.advanceTimersByTime(300);
    captured.stdout = [];
    handle.stop();
    const out = captured.stdout.join('');
    expect(out).toContain(ERASE_LINE);
    expect(out).toContain('\x1b[?25h');
    expect(handle.active).toBe(false);
  });

  it('stop is idempotent', () => {
    const handle = startLoading('Building extension...');
    rstest.advanceTimersByTime(300);
    handle.stop();
    captured.stdout = [];
    handle.stop();
    expect(captured.stdout.join('')).toBe('');
  });

  it('interruptLoading erases the frame and the next tick redraws below', () => {
    const handle = startLoading('Compiling...');
    rstest.advanceTimersByTime(300);
    captured.stdout = [];
    interruptLoading();
    expect(captured.stdout.join('')).toBe(ERASE_LINE);
    captured.stdout = [];
    rstest.advanceTimersByTime(80);
    expect(captured.stdout.join('')).toContain('Compiling...');
    handle.stop();
  });

  it('logger output interrupts the active frame', () => {
    const handle = startLoading('Compiling...');
    rstest.advanceTimersByTime(300);
    captured.stdout = [];
    log('something happened');
    const out = captured.stdout.join('');
    expect(out.startsWith(ERASE_LINE)).toBe(true);
    expect(out).toContain('something happened');
    handle.stop();
  });

  it('is disabled when stdout is not a TTY', () => {
    Object.defineProperty(process.stdout, 'isTTY', { value: false, configurable: true });
    const handle = startLoading('Building extension...');
    expect(handle.active).toBe(false);
    rstest.advanceTimersByTime(1000);
    expect(captured.stdout.join('')).toBe('');
  });

  it('is disabled in CI', () => {
    process.env.CI = 'true';
    const handle = startLoading('Building extension...');
    expect(handle.active).toBe(false);
    rstest.advanceTimersByTime(1000);
    expect(captured.stdout.join('')).toBe('');
  });

  it('is disabled in verbose mode', () => {
    process.env.ADDFOX_VERBOSE = '1';
    const handle = startLoading('Building extension...');
    expect(handle.active).toBe(false);
    rstest.advanceTimersByTime(1000);
    expect(captured.stdout.join('')).toBe('');
  });

  it('starting a new loading stops the previous one', () => {
    const first = startLoading('First...');
    rstest.advanceTimersByTime(300);
    const second = startLoading('Second...');
    expect(first.active).toBe(false);
    rstest.advanceTimersByTime(300);
    expect(captured.stdout.join('')).toContain('Second...');
    second.stop();
  });
});
