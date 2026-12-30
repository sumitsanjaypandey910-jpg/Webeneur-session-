import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSampleLeads,
  computeLeadStats,
  filterLeads,
  generateReferenceCode,
  LEAD_CONSTRAINTS,
  serializeLeadsToCsv,
  validateLeadInput,
} from './leadValidation';
import type { LeadRecord } from '../types/lead';

const baseDate = new Date('2026-12-30T10:00:00.000Z');

const sampleRecords: LeadRecord[] = [
  {
    id: 'lead-1',
    parentName: 'Priya Sharma',
    mobile: '+91 98765 43210',
    email: 'priya@example.com',
    childAge: '6–8 years',
    city: 'Pune',
    status: 'new',
    notes: '',
    source: 'landing_page',
    referenceCode: 'MGU-AB12CD',
    createdAt: baseDate,
    updatedAt: baseDate,
  },
  {
    id: 'lead-2',
    parentName: 'Amit Patel',
    mobile: '9820011223',
    email: '',
    childAge: '3–5 years',
    city: 'Mumbai',
    status: 'contacted',
    notes: 'Called once',
    source: 'landing_page',
    referenceCode: 'MGU-EF34GH',
    createdAt: baseDate,
    updatedAt: baseDate,
  },
  {
    id: 'lead-3',
    parentName: 'Sneha Rao',
    mobile: '+91 98111 22334',
    email: 'sneha@example.com',
    childAge: '9–12 years',
    city: 'Pune',
    status: 'confirmed',
    notes: 'Will attend',
    source: 'admin_manual',
    referenceCode: 'MGU-IJ56KL',
    createdAt: baseDate,
    updatedAt: baseDate,
  },
];

test('validateLeadInput accepts valid parent lead with optional email blank', () => {
  const result = validateLeadInput({
    parentName: '  Priya   Sharma ',
    mobile: '+91 98765 43210',
    email: '',
    childAge: '6–8 years',
    city: ' Pune ',
  });

  assert.equal(result.valid, true);
  assert.equal(result.sanitized.parentName, 'Priya Sharma');
  assert.equal(result.sanitized.city, 'Pune');
  assert.equal(result.sanitized.childAge, '6–8 years');
});

test('validateLeadInput rejects missing name, invalid mobile, bad email, and invalid age', () => {
  const result = validateLeadInput({
    parentName: 'A',
    mobile: '123',
    email: 'not-an-email',
    childAge: '13–15 years',
    city: '',
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.parentName);
  assert.ok(result.errors.mobile);
  assert.ok(result.errors.email);
  assert.ok(result.errors.childAge);
});

test('generateReferenceCode matches Firestore schema regex', () => {
  const code = generateReferenceCode(() => 0.42);
  assert.match(code, LEAD_CONSTRAINTS.referenceCodePattern);
});

test('filterLeads filters accurately by status, age group, and search query', () => {
  assert.equal(filterLeads(sampleRecords, { status: 'confirmed' }).length, 1);
  assert.equal(filterLeads(sampleRecords, { age: '3–5 years' }).length, 1);
  assert.equal(filterLeads(sampleRecords, { search: 'pune' }).length, 2);
  assert.equal(filterLeads(sampleRecords, { search: 'MGU-EF34GH' }).length, 1);
  assert.equal(filterLeads(sampleRecords, { search: 'missing' }).length, 0);
});

test('computeLeadStats tallies statuses and age brackets accurately', () => {
  const stats = computeLeadStats(sampleRecords);
  assert.equal(stats.total, 3);
  assert.equal(stats.newCount, 1);
  assert.equal(stats.contactedCount, 1);
  assert.equal(stats.confirmedCount, 1);
  assert.equal(stats.archivedCount, 0);
  assert.equal(stats.byAge['3–5 years'], 1);
  assert.equal(stats.byAge['6–8 years'], 1);
  assert.equal(stats.byAge['9–12 years'], 1);
});

test('serializeLeadsToCsv quotes commas and neutralizes formula injection', () => {
  const riskyLead: LeadRecord = {
    ...sampleRecords[0],
    parentName: '=HYPERLINK("http://evil")',
    notes: 'Prefers morning, calls after 5pm',
  };
  const csv = serializeLeadsToCsv([riskyLead]);
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[1].includes("'=HYPERLINK"));
  assert.ok(lines[1].includes('"Prefers morning, calls after 5pm"'));
});

test('buildSampleLeads produces valid blueprint-compliant records', () => {
  const samples = buildSampleLeads();
  assert.ok(samples.length <= 10);
  for (const sample of samples) {
    const check = validateLeadInput(sample);
    assert.equal(check.valid, true, `Sample failed validation: ${sample.parentName}`);
    assert.match(sample.referenceCode, LEAD_CONSTRAINTS.referenceCodePattern);
  }
});
