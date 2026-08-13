import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { AxiosError } from 'axios';
import authAxios from '@/api/AuthAxios';
import {
  classRemindersSendTestEmail,
  classRemindersSendTestSMS,
  createNewSheerIDProgram,
  deleteSheerIDProgram,
  getClassDetail,
  getClassReminderSettings,
  getClassRemindersTemplates,
  getClassRoster,
  getClassSchedule,
  getClassScheduleAdmin,
  getCovidTemplate,
  getSheerIDProgram,
  getSheerIDProgramStats,
  getSheerIDProgramStatsDetails,
  getSheerIDPrograms,
  getSheerIDSettings,
  getSheerIDTemplates,
  refreshSchedule,
  saveCovidTemplate,
  updateClassDetail,
  updateClassRemindersSettings,
  updateSheerIDProgram,
  updateSheerIDSettings,
} from '@/api/programs.api';

jest.mock('@/api/AuthAxios');

function mockResponse<T>(data: T) {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {} as AxiosError['config'],
  };
}

describe('programs.api', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('class reminders', () => {
    it('getClassSchedule fetches schedule', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ classes: [] }));

      await expect(getClassSchedule()).resolves.toEqual({ classes: [] });
      expect(authAxios.get).toHaveBeenCalledWith('/class-reminders');
    });

    it('getClassScheduleAdmin fetches admin schedule', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ admin: true }));

      await expect(getClassScheduleAdmin()).resolves.toEqual({ admin: true });
      expect(authAxios.get).toHaveBeenCalledWith('/class-reminders/admin');
    });

    it('getClassDetail fetches a class by uuid', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ id: 'class-1' }));

      await expect(getClassDetail('class-1')).resolves.toEqual({
        id: 'class-1',
      });
      expect(authAxios.get).toHaveBeenCalledWith('/class-reminders/class-1');
    });

    it('updateClassDetail puts class payload', async () => {
      const payload = { name: 'Yoga' };
      jest
        .mocked(authAxios.put)
        .mockResolvedValueOnce(mockResponse({ updated: true }));

      await expect(updateClassDetail('class-1', payload)).resolves.toEqual({
        updated: true,
      });
      expect(authAxios.put).toHaveBeenCalledWith(
        '/class-reminders/class-1',
        payload
      );
    });

    it('getClassRoster posts roster payload', async () => {
      const payload = { class_uuid: 'class-1' };
      jest
        .mocked(authAxios.post)
        .mockResolvedValueOnce(mockResponse({ roster: [] }));

      await expect(getClassRoster(payload)).resolves.toEqual({ roster: [] });
      expect(authAxios.post).toHaveBeenCalledWith(
        '/class-reminders/roster',
        payload
      );
    });

    it('getClassReminderSettings fetches settings', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ enabled: true }));

      await expect(getClassReminderSettings()).resolves.toEqual({
        enabled: true,
      });
      expect(authAxios.get).toHaveBeenCalledWith('/class-reminders/settings');
    });

    it('updateClassRemindersSettings posts settings payload', async () => {
      const payload = { enabled: false };
      jest
        .mocked(authAxios.post)
        .mockResolvedValueOnce(mockResponse({ saved: true }));

      await expect(updateClassRemindersSettings(payload)).resolves.toEqual({
        saved: true,
      });
      expect(authAxios.post).toHaveBeenCalledWith(
        '/class-reminders/settings',
        payload
      );
    });

    it('refreshSchedule posts refresh endpoint', async () => {
      jest
        .mocked(authAxios.post)
        .mockResolvedValueOnce(mockResponse({ refreshed: true }));

      await expect(refreshSchedule()).resolves.toEqual({ refreshed: true });
      expect(authAxios.post).toHaveBeenCalledWith('/class-reminders/refresh');
    });

    it('getClassRemindersTemplates uses default brandbot filter', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ templates: [] }));

      await expect(getClassRemindersTemplates()).resolves.toEqual({
        templates: [],
      });
      expect(authAxios.get).toHaveBeenCalledWith(
        '/class-reminders/templates?filter=brandbot'
      );
    });

    it('getClassRemindersTemplates accepts custom filter', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ templates: [] }));

      await expect(getClassRemindersTemplates('custom')).resolves.toEqual({
        templates: [],
      });
      expect(authAxios.get).toHaveBeenCalledWith(
        '/class-reminders/templates?filter=custom'
      );
    });

    it('classRemindersSendTestSMS posts sms test payload', async () => {
      const payload = { phone: '+15551234567' };
      jest
        .mocked(authAxios.post)
        .mockResolvedValueOnce(mockResponse({ sent: true }));

      await expect(classRemindersSendTestSMS(payload)).resolves.toEqual({
        sent: true,
      });
      expect(authAxios.post).toHaveBeenCalledWith(
        '/class-reminders/sms-test',
        payload
      );
    });

    it('classRemindersSendTestEmail posts email test payload', async () => {
      const payload = { email: 'test@example.com' };
      jest
        .mocked(authAxios.post)
        .mockResolvedValueOnce(mockResponse({ sent: true }));

      await expect(classRemindersSendTestEmail(payload)).resolves.toEqual({
        sent: true,
      });
      expect(authAxios.post).toHaveBeenCalledWith(
        '/class-reminders/email-test',
        payload
      );
    });

    it('getCovidTemplate fetches covid template', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ body: 'template' }));

      await expect(getCovidTemplate()).resolves.toEqual({ body: 'template' });
      expect(authAxios.get).toHaveBeenCalledWith('/class-reminders/covid');
    });

    it('saveCovidTemplate posts covid template payload', async () => {
      const payload = { body: 'updated' };
      jest
        .mocked(authAxios.post)
        .mockResolvedValueOnce(mockResponse({ saved: true }));

      await expect(saveCovidTemplate(payload)).resolves.toEqual({
        saved: true,
      });
      expect(authAxios.post).toHaveBeenCalledWith(
        '/class-reminders/covid',
        payload
      );
    });
  });

  describe('sheerid programs', () => {
    it('getSheerIDPrograms fetches programs list', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ programs: [] }));

      await expect(getSheerIDPrograms()).resolves.toEqual({ programs: [] });
      expect(authAxios.get).toHaveBeenCalledWith('/sheerid-programs');
    });

    it('getSheerIDProgram fetches a program by uuid', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ id: 'prog-1' }));

      await expect(getSheerIDProgram('prog-1')).resolves.toEqual({
        id: 'prog-1',
      });
      expect(authAxios.get).toHaveBeenCalledWith('/sheerid-programs/prog-1');
    });

    it('updateSheerIDSettings posts settings payload', async () => {
      const payload = { enabled: true };
      jest
        .mocked(authAxios.post)
        .mockResolvedValueOnce(mockResponse({ saved: true }));

      await expect(updateSheerIDSettings(payload)).resolves.toEqual({
        saved: true,
      });
      expect(authAxios.post).toHaveBeenCalledWith(
        '/sheerid-programs/settings',
        payload
      );
    });

    it('getSheerIDSettings fetches settings', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ enabled: true }));

      await expect(getSheerIDSettings()).resolves.toEqual({ enabled: true });
      expect(authAxios.get).toHaveBeenCalledWith('/sheerid-programs/settings');
    });

    it('getSheerIDProgramStats fetches stats by uuid', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ total: 10 }));

      await expect(getSheerIDProgramStats('prog-1')).resolves.toEqual({
        total: 10,
      });
      expect(authAxios.get).toHaveBeenCalledWith(
        '/sheerid-programs/stats/prog-1'
      );
    });

    it('getSheerIDProgramStatsDetails uses default empty filter', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ details: [] }));

      await expect(getSheerIDProgramStatsDetails('prog-1')).resolves.toEqual({
        details: [],
      });
      expect(authAxios.get).toHaveBeenCalledWith(
        '/sheerid-programs/stats/prog-1/details?filter='
      );
    });

    it('getSheerIDProgramStatsDetails accepts custom filter', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ details: [] }));

      await expect(
        getSheerIDProgramStatsDetails('prog-1', 'approved')
      ).resolves.toEqual({ details: [] });
      expect(authAxios.get).toHaveBeenCalledWith(
        '/sheerid-programs/stats/prog-1/details?filter=approved'
      );
    });

    it('getSheerIDTemplates fetches templates with filter', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse({ templates: [] }));

      await expect(getSheerIDTemplates('email')).resolves.toEqual({
        templates: [],
      });
      expect(authAxios.get).toHaveBeenCalledWith(
        '/sheerid-programs/templates?filter=email'
      );
    });

    it('createNewSheerIDProgram posts program payload', async () => {
      const payload = { name: 'Student Discount' };
      jest
        .mocked(authAxios.post)
        .mockResolvedValueOnce(mockResponse({ id: 'prog-new' }));

      await expect(createNewSheerIDProgram(payload)).resolves.toEqual({
        id: 'prog-new',
      });
      expect(authAxios.post).toHaveBeenCalledWith('/sheerid-programs', payload);
    });

    it('updateSheerIDProgram puts program payload', async () => {
      const payload = { name: 'Updated' };
      jest
        .mocked(authAxios.put)
        .mockResolvedValueOnce(mockResponse({ updated: true }));

      await expect(updateSheerIDProgram('prog-1', payload)).resolves.toEqual({
        updated: true,
      });
      expect(authAxios.put).toHaveBeenCalledWith(
        '/sheerid-programs/prog-1',
        payload
      );
    });

    it('deleteSheerIDProgram deletes program by id', async () => {
      jest
        .mocked(authAxios.delete)
        .mockResolvedValueOnce(mockResponse({ deleted: true }));

      await expect(deleteSheerIDProgram('prog-1')).resolves.toEqual({
        deleted: true,
      });
      expect(authAxios.delete).toHaveBeenCalledWith('/sheerid-programs/prog-1');
    });
  });
});
