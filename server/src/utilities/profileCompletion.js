// Calculate a student's profile completion percentage and list missing sections.
function calculateProfileCompletion(profile, skillCount, interestCount) {
  if (!profile) {
    return {
      percentage: 0,
      completedFields: [],
      missingFields: [
        "fullName",
        "departmentAndYear",
        "bio",
        "availability",
        "links",
        "skills",
        "interests"
      ]
    };
  }

  const checks = [
    {
      key: "fullName",
      weight: 15,
      isComplete: Boolean(profile.full_name && profile.full_name.trim().length > 0)
    },
    {
      key: "departmentAndYear",
      weight: 15,
      isComplete: Boolean(profile.department_id && profile.study_year)
    },
    {
      key: "bio",
      weight: 20,
      isComplete: Boolean(profile.bio && profile.bio.trim().length > 0)
    },
    {
      key: "availability",
      weight: 10,
      isComplete: Boolean(profile.availability && profile.availability.trim().length > 0)
    },
    {
      key: "links",
      weight: 15,
      isComplete: Boolean(
        (profile.github_url && profile.github_url.trim().length > 0) ||
          (profile.portfolio_url && profile.portfolio_url.trim().length > 0)
      )
    },
    {
      key: "skills",
      weight: 15,
      isComplete: Number(skillCount) > 0
    },
    {
      key: "interests",
      weight: 10,
      isComplete: Number(interestCount) > 0
    }
  ];

  let percentage = 0;
  const completedFields = [];
  const missingFields = [];

  for (const item of checks) {
    if (item.isComplete) {
      percentage += item.weight;
      completedFields.push(item.key);
    } else {
      missingFields.push(item.key);
    }
  }

  return {
    percentage: percentage,
    completedFields: completedFields,
    missingFields: missingFields
  };
}

module.exports = {
  calculateProfileCompletion
};

