import { render, screen } from '@testing-library/react';
import App from './App';

test('renders FRAS application and shows login screen', () => {
  render(<App />);
  const titleElement = screen.getByText(/Facial Recognition Attendance System/i);
  expect(titleElement).toBeInTheDocument();
});

