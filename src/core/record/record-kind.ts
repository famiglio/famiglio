/**
 * @file Says where one record of famiglio is, and what it has.
 */

/**
 * A record of the copies that famiglio wrote from one repository.
 */
export interface RecordKind {
  /**
   * The path of the record, inside the project.
   */
  file: string;
  /**
   * The key of the list of copies in the record.
   */
  key: string;
}
