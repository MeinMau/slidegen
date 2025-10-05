import React, { useState, useEffect } from 'react';
import GameLogic from '../components/GameLogic.js';
import styles from '../styles/FileUploader.module.css'
import BufUtils from '../utils/BufUtils.js'

export default function Slides() {

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [percent, setPercent] = useState(0);


  function triggerDownload(fileUrl, filename) {
    const a = document.createElement('a');
    a.href = fileUrl;
    a.download = filename; // nombre del archivo sugerido
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    const {
      avatars: { checked: avatarsInput },
      sorting: { value: sortingInput },
      hdtemplate: { checked: hdTemplateInput },
      slidetie: { checked: slideTieInput },
      judge: { files: [judgeInput] },
      staff: { files: [staffInput] },
      eliminations: { value: elimInput },
      template: { files: [templateInput] }
    } = e.target.elements;

    if (!judgeInput || !staffInput || !templateInput || !sortingInput || !elimInput) {
      return alert('Both judge and staff sheets are required.');
    }

    if (typeof avatarsInput !== "boolean") {
      return alert('Invalid checkbox option selected.');
    }

    if (typeof hdTemplateInput !== "boolean") {
      return alert('Invalid checkbox option selected.');
    }

    if (typeof slideTieInput !== "boolean") {
      return alert('Invalid checkbox option selected.');
    }
    // Check file extensions
    if (!judgeInput.name.endsWith('.xlsx') || !staffInput.name.endsWith('.xlsx') || !templateInput.name.endsWith('.pptx')) {
      return alert('Invalid file format.\nOnly .xlsx files are allowed for judge and staff sheets. Only .pptx files are allowed for template.');
    }

    const validSortingOptions = ["best2worst", "worst2best", "closest2five", "h2ldev", "l2hdev", "nosorting"];
    if (!validSortingOptions.includes(sortingInput)) {
      return alert('Invalid sorting option selected.');
    }

    if (isNaN(elimInput) || elimInput < 0 || elimInput > 200) {
      return alert('Number of eliminations must be between 0 and 200.');
    }

    const [judgeSheet, judges, staffSheet, template] = await Promise.all([
      BufUtils.readJudgeSheet(judgeInput),
      BufUtils.getJudges(judgeInput),
      BufUtils.readStaffSheet(staffInput),
      BufUtils.returnBuffer(templateInput)
    ]);

    if (template.byteLength > 5e+6) return alert("Template must be lighter than 5mbs.");
    if (judgeSheet.length === 0 || judges.length === 0) return alert("Submit a proper judge sheet.\nUse the how to use hyperlink to check this tool's guide.");

    const options = {
      sorting: sortingInput,
      avatars: avatarsInput,
      hdtemplate: hdTemplateInput,
      slidetie: slideTieInput
    };

    const response = {
      jSheet: judgeSheet,
      sSheet: staffSheet,
      judges,
      eliminations: elimInput,
      options,
      template
    }

    try {
      const game = new GameLogic();
      setIsSubmitting(true);

      await game.startGame(response);
      await game.trySlides(response, setPercent, (url) => {
        console.log("ID link: " + url)
        triggerDownload(url, "Slides.pptx")
      });

    } catch (error) {
      setPercent(0);
      return alert(error.message);
    } finally {
      setPercent(0);
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className={styles.mainContainer}>
        <h1 className={styles.title}>Slide Generator</h1>
        by meinmau<br /><br />
        <a href='https://docs.google.com/document/d/1D_f-9pOKWHy8v7I7D4562u6BeWGlnuxT76tFly72Af4/edit?usp=sharing'>how to use</a>
        <br /><br />

        <form className={styles.form} onSubmit={handleSubmit} style={{ '--percent': `${percent}%` }}>
          <div className={styles.formInput}>
            <label>
              judge sheet:
              <input name="judge" type="file" accept=".xlsx, .xls" required />
            </label>
          </div>
          <div className={styles.formInput}>
            <label>
              staff sheet:
              <input name="staff" type="file" accept=".xlsx, .xls" required />
            </label>
          </div>

          <div className={styles.formInput}>
            <label>
              template slides:
              <input name="template" type="file" accept=".pptx" required />
            </label>
          </div>

          <div className={styles.formInput}>
            <label>number of eliminations:
              <input type="number" name="eliminations" min="0" max="200" placeholder='0 - 200' required />
            </label>
          </div>

          <button type="button" onClick={() => setShowOptions(true)}>misc options</button>

          <div className={`${styles.popupButtomLayer} ${showOptions ? styles.show : styles.hide}`}>
            <div className={styles.popupContainer}>
              <h2>Misc Options:</h2>

              <div className={`${styles.formCheck} ${styles.gap}`} >
                <input type="checkbox" name="avatars" />
                <label htmlFor="avatars"> <b>generate avatars (read guide)</b></label>
              </div>


              <div className={`${styles.formCheck} ${styles.gap}`} >
                <input type="checkbox" name="hdtemplate" />
                <label htmlFor="hdtemplate"> <b>1920x1080 template</b></label>
              </div>

              <div className={`${styles.formCheck} ${styles.gap}`} >
                <input type="checkbox" name="slidetie" defaultChecked={true} />
                <label htmlFor="slidetie"> <b>slide tie on avg & sdv match</b></label>
              </div>

              <div className={`${styles.formInput} ${styles.gap}`}>
                <label htmlFor="sorting">sorting method:</label>
                <select name="sorting" defaultValue={'best2worst'}>
                  <option value="best2worst">Best average to worst average</option>
                  <option value="worst2best">Worst average to best average</option>
                  <option value="h2ldev">Highest sdv to lowest sdv</option>
                  <option value="l2hdev">Lowest sdv to highest sdv</option>
                  <option value="closest2five">Closest to a score of 5</option>
                  <option value="nosorting">No sorting (by timestamp)</option>
                </select>
              </div>

              <button type="button" onClick={() => setShowOptions(false)}>close options</button>
            </div>
          </div>

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Processing...' : 'generate slides!!'}
          </button>
        </form>
      </div >
    </>
  );

}


