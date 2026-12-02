import { describe, expect, it } from 'vitest';
import { calculateReport, componentGrade, parseReportScores, reportComponents } from './report-scoring';

const scores = (value: string) => Object.fromEntries(reportComponents.map(item => [item.id, value]));
describe('report score proposal', () => {
  it('grades individual scores after rounding to one decimal using the agreed thresholds', () => {
    expect(componentGrade(8594)).toBe('B');
    expect(componentGrade(8595)).toBe('A');
    expect(componentGrade(7095)).toBe('B');
    expect(componentGrade(5995)).toBe('C');
    expect(componentGrade(5994)).toBe('D');
    expect(componentGrade(10001)).toBeNull();
  });
  it('uses all seventeen equally weighted components and rounds before grading', () => {
    expect(calculateReport(parseReportScores(scores('85.94'))!)).toEqual({ averageTenths: 859, grade: 'B' });
    expect(calculateReport(parseReportScores(scores('85.95'))!)).toEqual({ averageTenths: 860, grade: 'A' });
    expect(calculateReport(parseReportScores(scores('70.95'))!)).toEqual({ averageTenths: 710, grade: 'B' });
    expect(calculateReport(parseReportScores(scores('59.95'))!)).toEqual({ averageTenths: 600, grade: 'C' });
    expect(calculateReport(parseReportScores(scores('59.94'))!)).toEqual({ averageTenths: 599, grade: 'D' });
  });
  it('does not calculate incomplete or invalid scores', () => {
    expect(calculateReport(parseReportScores({ [reportComponents[0].id]: '80' })!)).toBeNull();
    expect(parseReportScores({ bad: '1' })).toBeNull();
    expect(parseReportScores({ [reportComponents[0].id]: '100.01' })).toBeNull();
    expect(parseReportScores({ [reportComponents[0].id]: '80.001' })).toBeNull();
  });
});
