import { MemoryRouter } from 'react-router-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppProvider } from '@edx/frontend-platform/react';
import { IntlProvider } from '@edx/frontend-platform/i18n';

import { initializeTestStore } from '@src/setupTest';
import courseOutlineMessages from '@src/course-home/outline-tab/messages';
import SidebarContext from '../../SidebarContext';
import CourseOutlineTray from './CourseOutlineTray';
import { ID as outlineSidebarId } from './constants';
import messages from './messages';

describe('<CourseOutlineTray />', () => {
  let store;
  let section = {};
  let sequence = {};
  let unit;
  let unitId;
  let courseId;
  let mockData;
  // Both levels are collapsible headers now, so they are addressed by the accessible
  // name the collapsible builds from its title plus the screen-reader completion text.
  let sectionButtonName;
  let sequenceButtonName;

  const initTestStore = async (options) => {
    store = await initializeTestStore(options);
    const state = store.getState();
    courseId = state.courseware.courseId;
    [unitId] = Object.keys(state.models.units);

    if (Object.keys(state.courseware.courseOutline).length) {
      const [activeSequenceId] = Object.keys(state.courseware.courseOutline.sequences);
      sequence = state.courseware.courseOutline.sequences[activeSequenceId];
      const activeSectionId = Object.keys(state.courseware.courseOutline.sections)[0];
      section = state.courseware.courseOutline.sections[activeSectionId];
      [unitId] = sequence.unitIds;
      unit = state.courseware.courseOutline.units[unitId];
      sectionButtonName = `${section.title} , ${courseOutlineMessages.incompleteSection.defaultMessage}`;
      sequenceButtonName = `${sequence.title} , ${courseOutlineMessages.incompleteAssignment.defaultMessage}`;
    }

    mockData = {
      courseId,
      unitId,
      currentSidebar: outlineSidebarId,
      toggleSidebar: jest.fn(),
    };
  };

  function renderWithProvider(testData = {}) {
    const { container } = render(
      <AppProvider store={store} wrapWithRouter={false}>
        <IntlProvider locale="en">
          <SidebarContext.Provider value={{ ...mockData, ...testData }}>
            <MemoryRouter>
              <CourseOutlineTray />
            </MemoryRouter>
          </SidebarContext.Provider>
        </IntlProvider>
      </AppProvider>,
    );
    return container;
  }

  it('renders correctly when course outline is loading', async () => {
    await initTestStore({ excludeFetchOutlineSidebar: true });
    renderWithProvider();

    expect(screen.getByText(messages.loading.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.courseOutlineTitle.defaultMessage)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Course outline' })).not.toBeInTheDocument();
  });

  it('doesn\'t render when outline sidebar is disabled', async () => {
    await initTestStore({ enableNavigationSidebar: { enable_navigation_sidebar: false } });
    renderWithProvider();

    await expect(screen.queryByText(messages.loading.defaultMessage)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: section.title })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: messages.toggleCourseOutlineTrigger.defaultMessage })).not.toBeInTheDocument();
  });

  it('renders correctly when course outline is loaded', async () => {
    await initTestStore();
    renderWithProvider();

    await expect(screen.queryByText(messages.loading.defaultMessage)).not.toBeInTheDocument();
    expect(screen.getByText(messages.courseOutlineTitle.defaultMessage)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: messages.toggleCourseOutlineTrigger.defaultMessage })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: sectionButtonName })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: sequenceButtonName })).toBeInTheDocument();
    expect(screen.getByText(unit.title)).toBeInTheDocument();
  });

  it('collapses sidebar correctly when toggle button is clicked', async () => {
    const user = userEvent.setup();
    const mockToggleSidebar = jest.fn();
    await initTestStore();
    renderWithProvider({ toggleSidebar: mockToggleSidebar });

    const collapseBtn = screen.getByRole('button', { name: messages.toggleCourseOutlineTrigger.defaultMessage });
    expect(collapseBtn).toBeInTheDocument();

    await user.click(collapseBtn);
    expect(mockToggleSidebar).toHaveBeenCalledWith(null);
  });

  it('expands the section and sequence holding the active unit by default', async () => {
    await initTestStore();
    renderWithProvider();

    // The whole tree is rendered at once, with the path to the active unit already open.
    expect(screen.getByRole('button', { name: sectionButtonName })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: sequenceButtonName })).toBeInTheDocument();
    expect(screen.getByText(unit.title)).toBeInTheDocument();
  });

  it('collapses the whole branch when its section header is clicked again', async () => {
    const user = userEvent.setup();
    await initTestStore();
    renderWithProvider();

    expect(screen.getByText(unit.title)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: sectionButtonName }));
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: sequenceButtonName })).not.toBeInTheDocument();
      expect(screen.queryByText(unit.title)).not.toBeInTheDocument();
    });

    // The section header itself stays put, so the branch can be reopened in place.
    await user.click(screen.getByRole('button', { name: sectionButtonName }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: sequenceButtonName })).toBeInTheDocument();
    });
  });

  it('keeps only one sequence expanded at a time', async () => {
    await initTestStore();
    const otherSequenceId = section.sequenceIds.find(id => id !== sequence.id);

    if (!otherSequenceId) {
      return;
    }

    const user = userEvent.setup();
    const state = store.getState();
    const otherSequence = state.courseware.courseOutline.sequences[otherSequenceId];
    const otherUnit = state.courseware.courseOutline.units[otherSequence.unitIds[0]];
    renderWithProvider();

    expect(screen.getByText(unit.title)).toBeInTheDocument();

    await user.click(screen.getByRole('button', {
      name: `${otherSequence.title} , ${courseOutlineMessages.incompleteAssignment.defaultMessage}`,
    }));

    await waitFor(() => {
      expect(screen.getByText(otherUnit.title)).toBeInTheDocument();
      expect(screen.queryByText(unit.title)).not.toBeInTheDocument();
    });
  });
});
