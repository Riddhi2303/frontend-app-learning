import { useMemo } from 'react';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from '@edx/frontend-platform/i18n';
import { AppProvider } from '@edx/frontend-platform/react';

import { initializeTestStore } from '@src/setupTest';
import courseOutlineMessages from '@src/course-home/outline-tab/messages';
import SidebarContext from '../../../SidebarContext';
import SidebarSection from './SidebarSection';

describe('<SidebarSection />', () => {
  let mockOnToggle;
  let store;
  let section;
  const childContent = 'sequence placeholder';

  const initTestStore = async (options) => {
    store = await initializeTestStore(options);
    const state = store.getState();
    const [activeSectionId] = Object.keys(state.courseware.courseOutline.sections);
    section = state.courseware.courseOutline.sections[activeSectionId];
  };

  const RootWrapper = (props) => {
    const mockData = useMemo(() => ({ toggleSidebar: jest.fn() }), []);

    return (
      <AppProvider store={store} wrapWithRouter={false}>
        <IntlProvider locale="en">
          <SidebarContext.Provider value={mockData}>
            <SidebarSection
              section={section}
              isOpen={false}
              onToggle={mockOnToggle}
              {...props}
            >
              <li>{childContent}</li>
            </SidebarSection>
          </SidebarContext.Provider>
        </IntlProvider>
      </AppProvider>
    );
  };

  beforeEach(() => {
    mockOnToggle = jest.fn();
  });

  it('renders correctly when section is incomplete', async () => {
    await initTestStore();
    const { getByText, container } = render(<RootWrapper />);

    expect(getByText(section.title)).toBeInTheDocument();
    expect(getByText(`, ${courseOutlineMessages.incompleteSection.defaultMessage}`)).toBeInTheDocument();
    expect(container.querySelector('.text-success')).not.toBeInTheDocument();
  });

  it('renders correctly when section is complete', async () => {
    await initTestStore();
    const { getByText, getByTestId } = render(
      <RootWrapper section={{ ...section, completionStat: { completed: 4, total: 4 }, complete: true }} />,
    );

    expect(getByText(section.title)).toBeInTheDocument();
    expect(getByText(`, ${courseOutlineMessages.completedSection.defaultMessage}`)).toBeInTheDocument();
    expect(getByTestId('check-circle-icon')).toBeInTheDocument();
  });

  it('hides its children while collapsed and shows them once open', async () => {
    await initTestStore();
    const { queryByText, rerender } = render(<RootWrapper />);

    expect(queryByText(childContent)).not.toBeInTheDocument();

    rerender(<RootWrapper isOpen />);
    expect(queryByText(childContent)).toBeInTheDocument();
  });

  it('reports its own id when the header is clicked', async () => {
    const user = userEvent.setup();
    await initTestStore();
    const { getByText } = render(<RootWrapper />);

    await user.click(getByText(section.title));
    expect(mockOnToggle).toHaveBeenCalledTimes(1);
    expect(mockOnToggle).toHaveBeenCalledWith(section.id);
  });
});
