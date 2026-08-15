import { useEffect, useState } from 'react';
import classNames from 'classnames';
import { IconButton } from '@openedx/paragon';
import { useIntl } from '@edx/frontend-platform/i18n';
import { MenuOpen as MenuOpenIcon } from '@openedx/paragon/icons';

import { useModel } from '@src/generic/model-store';
import { LOADING } from '@src/constants';
import PageLoading from '@src/generic/PageLoading';
import SidebarSection from './components/SidebarSection';
import SidebarSequence from './components/SidebarSequence';
import { ID } from './constants';
import { useCourseOutlineSidebar, useOutlineSidebarMaxHeight } from './hooks';
import messages from './messages';

const CourseOutlineTray = () => {
  const intl = useIntl();

  const {
    courseId,
    unitId,
    isEnabledSidebar,
    currentSidebar,
    handleToggleCollapse,
    isActiveEntranceExam,
    shouldDisplayFullScreen,
    courseOutlineStatus,
    activeSequenceId,
    sections,
    sequences,
  } = useCourseOutlineSidebar();

  const {
    sectionId: activeSectionId,
  } = useModel('sequences', activeSequenceId);

  const sidebarRef = useOutlineSidebarMaxHeight();

  // Only one section and one sequence stay expanded at a time, so the outline never
  // grows into a wall of links. Both default to whatever contains the active unit.
  const [expandedSectionId, setExpandedSectionId] = useState(activeSectionId);
  const [expandedSequenceId, setExpandedSequenceId] = useState(activeSequenceId);

  // Re-open the path to the active unit whenever the learner moves to a unit in a
  // different sequence, including navigation from outside the sidebar (Next/Previous).
  useEffect(() => {
    setExpandedSectionId(activeSectionId);
    setExpandedSequenceId(activeSequenceId);
  }, [activeSectionId, activeSequenceId]);

  const handleToggleSection = (sectionId) => {
    setExpandedSectionId(openSectionId => (openSectionId === sectionId ? null : sectionId));
  };

  const handleToggleSequence = (sequenceId) => {
    setExpandedSequenceId(openSequenceId => (openSequenceId === sequenceId ? null : sequenceId));
  };

  const sidebarHeading = (
    <div className="outline-sidebar-heading-wrapper sticky d-flex justify-content-between align-self-start align-items-center bg-light-200 p-2.5 pl-4">
      <span className="outline-sidebar-heading mb-0 h4 text-dark-500">
        {intl.formatMessage(messages.courseOutlineTitle)}
      </span>
      <IconButton
        alt={intl.formatMessage(messages.toggleCourseOutlineTrigger)}
        className="outline-sidebar-toggle-btn flex-shrink-0 text-dark bg-light-200"
        iconAs={MenuOpenIcon}
        onClick={handleToggleCollapse}
      />
    </div>
  );

  if (!isEnabledSidebar || isActiveEntranceExam || currentSidebar !== ID) {
    return null;
  }

  if (courseOutlineStatus === LOADING) {
    return (
      <div className={classNames('outline-sidebar-wrapper', {
        'flex-shrink-0 mr-4 h-auto': !shouldDisplayFullScreen,
        'bg-white m-0 fixed-top w-100 vh-100': shouldDisplayFullScreen,
      })}
      >
        <section ref={sidebarRef} className="outline-sidebar w-100">
          {sidebarHeading}
          <PageLoading
            srMessage={intl.formatMessage(messages.loading)}
          />
        </section>
      </div>
    );
  }

  return (
    <div className={classNames('outline-sidebar-wrapper', {
      'flex-shrink-0 mr-4 h-auto': !shouldDisplayFullScreen,
      'bg-white m-0 fixed-top w-100 vh-100': shouldDisplayFullScreen,
    })}
    >
      <section ref={sidebarRef} className="outline-sidebar w-100">
        {sidebarHeading}
        <ol id="outline-sidebar-outline" className="list-unstyled">
          {Object.keys(sections).map((sectionId) => (
            <SidebarSection
              key={sectionId}
              section={sections[sectionId]}
              isOpen={expandedSectionId === sectionId}
              onToggle={handleToggleSection}
            >
              {sections[sectionId].sequenceIds.map((sequenceId) => (
                <SidebarSequence
                  key={sequenceId}
                  courseId={courseId}
                  sequence={sequences[sequenceId]}
                  isOpen={expandedSequenceId === sequenceId}
                  onToggle={handleToggleSequence}
                  activeUnitId={unitId}
                />
              ))}
            </SidebarSection>
          ))}
        </ol>
      </section>
    </div>
  );
};

CourseOutlineTray.ID = ID;

export default CourseOutlineTray;
