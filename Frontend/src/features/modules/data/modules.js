export const modules = {
  powerSystem: {
    id: "powerSystem",

    title: "Power System",

    modes: {
         placement: {
            categories : {
              mustKnow: [
                {
                  id: "transmission-lines",

                  title: "Transmission Lines",

                  difficulty: "Beginner",

                  estimatedTime: "3 hours",

                  askedIn : [
                    "L&T",
                    "ABB",
                    "TCS"
                  ],

                  overview: "Transmission lines are used to transport electrical power from generating stations to distribution centers.",

                  whatToLearn: [
                    "Types of Transmission Lines",

                    "Transmission Line Parameters",

                    "Transmission Line Losses",

                    "Transmission Line Protection",

                    "High Voltage Transmission",

                    "Recent Advances in Transmission Technology",

                    'Practical Applications of Transmission Lines',

                    'Future Trends in Transmission Line Technology',

                    "Transmission Line Design and Construction",

                    "Transmission Line Maintenance and Troubleshooting",

                    "Transmission Line Standards and Regulations"

                    
                  ],

                  resources: {
                          learn: [
                            {
                              title:
                                "Neso Academy - Transmission Lines",
                              type: "YouTube Playlist",
                              url: "https://youtube.com"
                            }
                          ],

                          revise: [
                            {
                              title: "Quick Revision Notes",
                              type: "PDF Notes",
                              url: "#"
                            }
                          ],

                          practice: [
                            {
                              title: "Numerical Practice Set",
                              type: "Question Bank",
                              url: "#"
                            }
                          ]
                        },

                  practiceChecklist: [
                    "Understand the different types of transmission lines",

                    "Calculate transmission line parameters",
                  ],

                  interviewQuestions: {
                      basic: [
                        "What is transmission line?",
                        "Why high voltage transmission?"
                      ],

                      intermediate: [
                        "Why transmission losses occur?"
                      ],

                      companyAsked: [
                        {
                          company: "L&T",
                          question:
                            "Explain different types of transmission lines.",
                          difficulty: "easy"
                        },

                        {
                          company: "ABB",
                          question:
                            "Calculate transmission line parameters.",
                          difficulty: "medium"
                        }
                      ]
                    },

                    doneCriteria: [
                      "Can explain transmission lines confidently",
                      "Solved 5 basic numericals",
                      "Completed practice checklist"
                    ]
                }


              ],

              frequentlyAsked: [],

              advanced: [],
            }
         },

         gate: {
            categories : {
              concepts: [],
              pyqs: [],
              advancedNumericals: []
            }
         }
         
    },  
  }
};