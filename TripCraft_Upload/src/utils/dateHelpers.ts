import { format, parse, differenceInDays } from 'date-fns';

export const formatDate = (date: string | Date, formatStr: string = 'MMM dd, yyyy'): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return format(dateObj, formatStr);
};

export const calculateTripDuration = (startDate: string, endDate: string): number => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  return differenceInDays(end, start) + 1;
};

export const parseDate = (dateStr: string, formatStr: string = 'yyyy-MM-dd'): Date => {
  return parse(dateStr, formatStr, new Date());
};
