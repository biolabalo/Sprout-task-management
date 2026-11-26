import { expect } from 'chai';
import { AppError } from '../../src/errors/AppError.js';
import {
  validateCreateTaskPayload,
  validateStatusFilter,
  validateTaskId,
  validateUpdateStatusPayload,
} from '../../src/validators/taskValidator.js';

describe('Task Validators (Unit)', () => {
  describe('validateCreateTaskPayload', () => {
    it('normalizes and trims a valid payload with default status and description', () => {
      const result = validateCreateTaskPayload({
        title: '  Ship onboarding flow  ',
      });

      expect(result).to.deep.equal({
        title: 'Ship onboarding flow',
        description: '',
        status: 'Pending',
      });
    });

    it('accepts explicit description and valid status', () => {
      const result = validateCreateTaskPayload({
        title: 'Verify CI pipeline',
        description: '  Ensure Mocha tests run on every push  ',
        status: 'In Progress',
      });

      expect(result).to.deep.equal({
        title: 'Verify CI pipeline',
        description: 'Ensure Mocha tests run on every push',
        status: 'In Progress',
      });
    });

    it('rejects missing or whitespace-only title', () => {
      expect(() => validateCreateTaskPayload({ description: 'Missing title' }))
        .to.throw(AppError)
        .and.satisfy((err) => err.statusCode === 400 && err.details[0].field === 'title');

      expect(() => validateCreateTaskPayload({ title: '    ' }))
        .to.throw(AppError)
        .and.satisfy((err) => err.statusCode === 400 && err.details[0].field === 'title');
    });

    it('rejects titles exceeding 150 characters', () => {
      expect(() => validateCreateTaskPayload({ title: 'a'.repeat(151) }))
        .to.throw(AppError)
        .and.satisfy((err) => err.statusCode === 400 && err.details[0].field === 'title');
    });

    it('rejects non-string description or description exceeding 2000 characters', () => {
      expect(() =>
        validateCreateTaskPayload({ title: 'Valid', description: 12345 }),
      )
        .to.throw(AppError)
        .and.satisfy((err) => err.statusCode === 400 && err.details[0].field === 'description');

      expect(() =>
        validateCreateTaskPayload({
          title: 'Valid',
          description: 'x'.repeat(2001),
        }),
      )
        .to.throw(AppError)
        .and.satisfy((err) => err.statusCode === 400 && err.details[0].field === 'description');
    });

    it('rejects unsupported status values', () => {
      expect(() =>
        validateCreateTaskPayload({ title: 'Valid', status: 'Archived' }),
      )
        .to.throw(AppError)
        .and.satisfy((err) => err.statusCode === 400 && err.details[0].field === 'status');
    });

    it('rejects non-object bodies', () => {
      for (const badBody of [null, undefined, 'string', ['array'], 42]) {
        expect(() => validateCreateTaskPayload(badBody))
          .to.throw(AppError)
          .and.have.property('statusCode', 400);
      }
    });
  });

  describe('validateUpdateStatusPayload', () => {
    it('accepts each valid workflow status', () => {
      for (const status of ['Pending', 'In Progress', 'Completed']) {
        expect(validateUpdateStatusPayload({ status })).to.deep.equal({
          status,
        });
      }
    });

    it('rejects missing or invalid status values', () => {
      for (const payload of [{}, { status: '' }, { status: 'Done' }, { status: 99 }]) {
        expect(() => validateUpdateStatusPayload(payload))
          .to.throw(AppError)
          .and.have.property('statusCode', 400);
      }
    });
  });

  describe('validateTaskId', () => {
    it('parses valid positive integer IDs', () => {
      expect(validateTaskId('1')).to.equal(1);
      expect(validateTaskId('42')).to.equal(42);
    });

    it('rejects non-numeric, zero, negative, decimal, or overflow IDs', () => {
      for (const rawId of ['0', '-5', 'abc', '1.5', '12abc', '999999999999']) {
        expect(() => validateTaskId(rawId))
          .to.throw(AppError)
          .and.have.property('statusCode', 400);
      }
    });
  });

  describe('validateStatusFilter', () => {
    it('returns null when omitted or empty', () => {
      expect(validateStatusFilter(undefined)).to.equal(null);
      expect(validateStatusFilter('')).to.equal(null);
      expect(validateStatusFilter('   ')).to.equal(null);
    });

    it('returns the valid status or throws 400 for unknown status', () => {
      expect(validateStatusFilter('Completed')).to.equal('Completed');
      expect(() => validateStatusFilter('Unknown'))
        .to.throw(AppError)
        .and.have.property('statusCode', 400);
    });
  });
});
